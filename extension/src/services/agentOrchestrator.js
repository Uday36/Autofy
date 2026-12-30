import {
  AGENT_STAGES,
  AUTO_APPLY_MODES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../shared/constants.js';
import { buildAutofillPlan } from '../content/autofill/fieldMatcher.js';
import {
  findDocumentFields,
  runContextResumeUpload,
} from '../popup/utils/documentAutomation.js';
import {
  buildDirectAutofillPayload,
  mergeAiAnswersIntoPlan,
  selectEligibleAiQuestions,
} from '../popup/utils/fillWorkflow.js';
import {
  createAgentSession,
  saveAgentSession,
} from './agentSessionStore.js';
import {
  downloadOptimizedResumePdf,
  downloadResumeFile,
  fetchAnswerMemories,
  generateApplicationAnswers,
  requestAgentDecision,
} from './api.js';
import {
  APPLICATION_STATUS,
  APPLICATION_WORKFLOWS,
  buildApplicationRecord,
  saveApplicationRecord,
} from './applicationHistory.js';
import { executeAutofillOnTab, executeRepeatableSectionsOnTab, uploadFileOnTab } from './autofill.js';
import { ensureContentScript } from './formDetection.js';
import { createJobContextId } from './jobDocumentStore.js';
import { waitForStepTransitionOnTab } from './multipageSession.js';
import { loadPersonalLibrarySafe } from './personalLibraryClient.js';
import {
  acquireTaskLock,
  getTask,
  getTaskStopSignal,
  releaseTaskLock,
  upsertTask,
} from './taskRegistry.js';
import { getLocalSavedAnswers } from './userAnswersStore.js';

const MAX_AGENT_STEPS = 8;
const MAX_ENTRY_HOPS = 2;
const TAB_LOAD_TIMEOUT_MS = 18000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

export function mapAgentStageToTaskStatus(stage) {
  switch (stage) {
    case AGENT_STAGES.SUBMITTED:
      return TASK_STATUSES.SUBMITTED;
    case AGENT_STAGES.PAUSED:
      return TASK_STATUSES.PAUSED;
    case AGENT_STAGES.STOPPED:
      return TASK_STATUSES.STOPPED;
    case AGENT_STAGES.ERROR:
    case AGENT_STAGES.UNSUPPORTED:
      return TASK_STATUSES.FAILED;
    case AGENT_STAGES.WAITING_FOR_LOGIN:
    case AGENT_STAGES.WAITING_FOR_CAPTCHA:
    case AGENT_STAGES.WAITING_FOR_USER_INFO:
    case AGENT_STAGES.READY_FOR_REVIEW:
    case AGENT_STAGES.AWAITING_USER_SUBMISSION:
      return TASK_STATUSES.WAITING;
    default:
      return TASK_STATUSES.RUNNING;
  }
}

async function waitForTabReady(tabId, { chromeApi, timeoutMs = TAB_LOAD_TIMEOUT_MS } = {}) {
  if (!chromeApi?.tabs?.get) return;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const tab = await chromeApi.tabs.get(tabId);
      if (tab?.status === 'complete' && /^https?:\/\//i.test(tab.url || '')) {
        return tab;
      }
    } catch {
      return null;
    }
    await sleep(350);
  }
  return null;
}

async function sendTabMessage(tabId, message, { chromeApi }) {
  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) {
    return { ok: false, error: injected.error || 'Could not inspect this page.' };
  }
  try {
    const res = await chromeApi.tabs.sendMessage(tabId, message);
    return res || { ok: false, error: 'No response from page.' };
  } catch {
    return { ok: false, error: 'Lost connection to the page. Click Resume to continue.' };
  }
}

/**
 * Checks a live tab for genuine submission confirmation evidence (read-only).
 * Never treats a filled form or final review page as submitted.
 */
export async function checkSubmissionConfirmationOnTab(
  { taskId, tabId, userId = '' },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const sendMessageFn = deps.sendTabMessage || ((tid, msg) => sendTabMessage(tid, msg, { chromeApi }));
  const upsertTaskFn = deps.upsertTask || ((t) => upsertTask(t, { chromeApi, syncBackend: Boolean(deps.syncBackend) }));
  const getTaskFn = deps.getTask || ((id) => getTask(id, { chromeApi }));

  if (!taskId || !Number.isInteger(tabId) || tabId <= 0) {
    return { ok: false, confirmed: false };
  }
  const existing = await getTaskFn(taskId);
  if (!existing || existing.status === TASK_STATUSES.SUBMITTED) {
    return { ok: true, confirmed: Boolean(existing?.submissionEvidence?.confirmed), task: existing };
  }

  const res = await sendMessageFn(tabId, {
    type: EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION,
  });
  if (!res?.ok || !res.confirmed) {
    return { ok: true, confirmed: false, task: existing };
  }

  const confirmedAt = new Date().toISOString();
  const updated = await upsertTaskFn({
    taskId,
    userId: userId || existing.userId || '',
    tabId,
    workflow: existing.workflow || TASK_WORKFLOWS.AUTO_APPLY,
    status: TASK_STATUSES.SUBMITTED,
    stage: AGENT_STAGES.SUBMITTED,
    message: res.confirmationText
      ? `Submission confirmed: ${res.confirmationText}`
      : 'Submission confirmed.',
    submissionEvidence: {
      confirmed: true,
      confirmationText: String(res.confirmationText || 'Submission confirmed').slice(0, 300),
      confirmedAt,
      url: String(res.url || existing.jobContext?.url || '').slice(0, 900),
    },
    progress: {
      ...(existing.progress || {}),
      submittedCount: Math.max(1, Number(existing.progress?.submittedCount) || 0),
    },
  });

  if (existing.userId || userId) {
    await saveApplicationRecord(
      existing.userId || userId,
      buildApplicationRecord({
        userId: existing.userId || userId,
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
        url: res.url || existing.jobContext?.url || '',
        companyName: existing.jobContext?.company || '',
        jobTitle: existing.jobContext?.title || '',
        location: existing.jobContext?.location || '',
        status: APPLICATION_STATUS.SUBMITTED_BY_USER,
        plan: [],
        fillResults: [],
      }),
      { workflow: APPLICATION_WORKFLOWS.AUTO_APPLY, chromeApi }
    ).catch(() => {});
  }

  return { ok: true, confirmed: true, task: updated };
}

/**
 * Shared Application Execution Engine used by BOTH Assisted Apply & Autonomous Apply:
 * 1. Reuses exact active tab (Assisted Apply) OR opens official job URL (Autonomous Apply).
 * 2. Extracts full job description & preserves context across redirects/new tabs.
 * 3. Checks login walls, CAPTCHAs, and unsupported platforms (pauses ONLY this task).
 * 4. Locates and clicks safe non-submit Apply entry buttons (never final Submit).
 * 5. Detects fields & fills using Personal Answer Library, Answer Memory, Resume Profile & AI.
 * 6. Attempts verified resume upload (preserving job-specific resume isolation + manual fallback).
 * 7. Advances safe multi-step Next/Continue controls with strict loop prevention.
 * 8. Verifies actual DOM values and stops strictly before final Submit/Apply.
 */
export async function runAutonomousApplication(
  {
    userId,
    job = {},
    existingSession = null,
    existingTabId = null,
    taskId = null,
    parentTaskId = null,
    mode = AUTO_APPLY_MODES.AUTONOMOUS,
    portalId = '',
    portalName = '',
    profile = null,
    resume = null,
    allowAiAnswers = false,
    syncBackend = false,
    onProgress = () => {},
    shouldStop = () => false,
    getStopReason = () => AGENT_STAGES.STOPPED,
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const sendMessageFn = deps.sendTabMessage || ((tid, msg) => sendTabMessage(tid, msg, { chromeApi }));
  const execAutofillFn = deps.executeAutofill || executeAutofillOnTab;
  const waitTransitionFn = deps.waitForStepTransition || waitForStepTransitionOnTab;
  const fetchMemoriesFn = deps.fetchMemories || (async () => {
    const [localList, remoteRes] = await Promise.all([
      getLocalSavedAnswers(userId),
      fetchAnswerMemories(100),
    ]);
    const remoteList = remoteRes?.ok && Array.isArray(remoteRes.data?.items)
      ? remoteRes.data.items
      : [];
    return [...localList, ...remoteList];
  });
  const generateAiFn = deps.generateAiAnswers || generateApplicationAnswers;
  const fetchLibraryFn = deps.loadPersonalLibrary || loadPersonalLibrarySafe;
  const reasonFn = deps.requestDecision || requestAgentDecision;
  const saveHistoryFn =
    deps.saveHistory ||
    ((record) =>
      saveApplicationRecord(userId, record, {
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
      }));
  const waitTabFn = deps.waitForTabReady || ((tid) => waitForTabReady(tid, { chromeApi }));
  const sleepFn = deps.sleepFn || sleep;
  const saveSessionFn = deps.saveSession || ((s) => saveAgentSession(s, { chromeApi }));
  const uploadResumeFn =
    deps.uploadResume === false
      ? null
      : deps.uploadResume ||
        (deps.downloadOriginal || typeof chromeApi?.runtime?.id === 'string'
          ? runContextResumeUpload
          : null);
  const upsertTaskFn =
    deps.upsertTask ||
    ((taskPatch) => upsertTask(taskPatch, { chromeApi, syncBackend }));

  const resolvedTaskId = taskId || existingSession?.taskId || existingSession?.id || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const resolvedMode = mode === AUTO_APPLY_MODES.ASSISTED || existingSession?.mode === AUTO_APPLY_MODES.ASSISTED
    ? AUTO_APPLY_MODES.ASSISTED
    : AUTO_APPLY_MODES.AUTONOMOUS;

  let session = existingSession
    ? {
        ...existingSession,
        taskId: resolvedTaskId,
        id: resolvedTaskId,
        mode: resolvedMode,
        portalId: portalId || existingSession.portalId || '',
        portalName: portalName || existingSession.portalName || '',
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
        aiDecisions: Array.isArray(existingSession.aiDecisions) ? existingSession.aiDecisions : [],
        filledValues: Array.isArray(existingSession.filledValues) ? existingSession.filledValues : [],
        actionSignatures: Array.isArray(existingSession.actionSignatures)
          ? existingSession.actionSignatures
          : [],
      }
    : createAgentSession({
        userId,
        job,
        tabId: Number.isInteger(existingTabId) ? existingTabId : null,
        taskId: resolvedTaskId,
        mode: resolvedMode,
        portalId,
      });

  if (portalName) {
    session.portalName = portalName;
  }

  acquireTaskLock(resolvedTaskId);

  const emit = async (patch = {}) => {
    session = { ...session, ...patch, taskId: resolvedTaskId, mode: resolvedMode };
    await saveSessionFn(session);
    const taskStatus = mapAgentStageToTaskStatus(session.stage);
    await upsertTaskFn({
      taskId: resolvedTaskId,
      parentTaskId: parentTaskId || null,
      userId: String(userId || session.userId || ''),
      tabId: Number.isInteger(session.tabId) ? session.tabId : null,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: resolvedMode,
      portalId: session.portalId || '',
      portalName: session.portalName || portalName || session.adapterName || '',
      status: taskStatus,
      stage: session.stage,
      message: session.message || '',
      jobContext: {
        jobId: session.job?.id || '',
        title: session.job?.title || '',
        company: session.job?.company || '',
        location: session.job?.location || '',
        url: session.currentUrl || session.job?.url || '',
        jobDescription: session.job?.jobDescription || '',
      },
      progress: {
        current: session.stepCount || 0,
        total: Math.max(session.stepCount || 0, 1),
        filledCount: session.filledTotal || 0,
        stepsCompleted: session.completedSteps?.length || 0,
        submittedCount: session.submissionEvidence?.confirmed ? 1 : 0,
      },
      pauseReason: session.pauseReason || '',
      error: session.stage === AGENT_STAGES.ERROR ? session.message || '' : '',
      allowAiAnswers: Boolean(allowAiAnswers),
      aiDecisions: (session.aiDecisions || []).slice(-10),
      manualItems: (session.manualItems || []).slice(-8),
      recovery: {
        stepFingerprint:
          session.clickedNextFingerprints?.[session.clickedNextFingerprints.length - 1] || '',
        entryHops: session.entryHops || 0,
        lastUrl: session.currentUrl || session.job?.url || '',
        actionSignatures: (session.actionSignatures || []).slice(-40),
        clickedNextFingerprints: (session.clickedNextFingerprints || []).slice(-40),
      },
      submissionEvidence: session.submissionEvidence,
    });
    onProgress(session);
    return session;
  };

  const recordDecision = async (decision, stepFp = '') => {
    const entry = {
      step: session.stepCount + 1,
      pagePurpose: decision?.pagePurpose || 'other',
      nextAction: decision?.nextAction || '',
      targetLabel: decision?.targetLabel || '',
      reason: String(decision?.reason || '').slice(0, 240),
      stepFingerprint: stepFp,
      timestamp: new Date().toISOString(),
    };
    const nextDecisions = [...(session.aiDecisions || []), entry].slice(-20);
    await emit({ aiDecisions: nextDecisions });
    return entry;
  };

  const checkCancelled = async () => {
    const registrySignal = getTaskStopSignal(resolvedTaskId);
    if (!shouldStop() && !registrySignal) return false;
    const reason =
      registrySignal === 'paused' || getStopReason() === AGENT_STAGES.PAUSED
        ? AGENT_STAGES.PAUSED
        : AGENT_STAGES.STOPPED;
    await emit({
      stage: reason,
      message:
        reason === AGENT_STAGES.PAUSED
          ? 'Automation paused. Click Resume anytime to continue.'
          : 'Automation stopped.',
    });
    return true;
  };

  try {
    // STEP 1 — Target exact active tab (Assisted Apply) OR open official job URL (Autonomous Apply)
    let tabId = session.tabId;
    if (!tabId) {
      if (!session.job.url || !/^https?:\/\//i.test(session.job.url)) {
        return emit({
          stage: AGENT_STAGES.ERROR,
          message: 'Job listing does not have a valid official application URL.',
        });
      }
      await emit({
        stage: AGENT_STAGES.OPENING_JOB,
        message: 'Opening job page...',
      });
      if (!chromeApi?.tabs?.create) {
        return emit({
          stage: AGENT_STAGES.UNSUPPORTED,
          message: 'Autonomous browser control requires running Autofy as a Chrome extension.',
        });
      }
      const createdTab = await chromeApi.tabs.create({
        url: session.job.url,
        active: resolvedMode === AUTO_APPLY_MODES.ASSISTED,
      });
      tabId = createdTab?.id || null;
      if (!tabId) {
        return emit({
          stage: AGENT_STAGES.ERROR,
          message: 'Could not open job tab in Chrome.',
        });
      }
      await emit({ tabId });
      await waitTabFn(tabId);
    }

    if (await checkCancelled()) return session;

    const answerMemories = await fetchMemoriesFn();
    let capturedJd = Boolean(session.job?.jobDescription && session.job.jobDescription.length >= 100);
    const allResults = [];

    // Main loop across entry navigation + multi-step form pages
    while (session.stepCount < MAX_AGENT_STEPS) {
      if (await checkCancelled()) return session;

      // STEP 2 — Extract complete job description once (preserve context across redirects/steps)
      if (!capturedJd) {
        await emit({
          stage: AGENT_STAGES.ANALYSING_JOB,
          message: 'Analysing job description...',
        });
        const extracted = await sendMessageFn(tabId, {
          type: EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS,
        });
        if (extracted?.ok) {
          capturedJd = true;
          await emit({
            job: {
              ...session.job,
              title: extracted.jobTitle || session.job.title,
              company: extracted.companyName || session.job.company,
              location: extracted.location || session.job.location,
              jobDescription: extracted.jobDescription || session.job.jobDescription,
            },
          });
        }
      }

      if (await checkCancelled()) return session;

      // STEP 3 — Inspect page for login, CAPTCHA, unsupported host, form, or Apply button
      await emit({
        stage: AGENT_STAGES.CHECKING_LOGIN,
        message: 'Checking login status & page structure...',
      });
      const state = await sendMessageFn(tabId, {
        type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
      });

      if (!state?.ok) {
        return emit({
          stage: AGENT_STAGES.PAUSED,
          pauseReason: 'access_required',
          message:
            state?.error ||
            'Could not inspect this tab. Grant site access or sign in, then click Resume.',
        });
      }

      const currentUrl = state.url || session.currentUrl;
      await emit({
        currentUrl,
        adapterName: state.adapterName || '',
        supportTier: state.supportTier || 'generic',
      });

      if (state.isUnsupported) {
        return emit({
          stage: AGENT_STAGES.UNSUPPORTED,
          message:
            state.unsupportedNote ||
            'This platform does not support automated applications. Complete it manually.',
        });
      }

      if (state.captchaDetected) {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
          pauseReason: 'captcha',
          message: 'CAPTCHA or anti-bot check detected. Complete it on the page, then click Resume.',
        });
      }

      if (state.loginRequired) {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_LOGIN,
          pauseReason: state.loginReason || 'login_required',
          message: state.loginReason || 'Sign in on the page, then click Resume.',
        });
      }

      // OBSERVE -> REASON (Gemini contextual decision with strict safety guardrails & graceful fallback)
      const stepFpEarly = state.scan?.stepInfo?.stepFingerprint || `step_${session.stepCount + 1}`;
      let aiDecision = null;
      if (state.observation && reasonFn) {
        await emit({
          stage: AGENT_STAGES.REASONING,
          message: 'Understanding page structure and next step...',
        });
        try {
          const decisionRes = await reasonFn({
            observation: state.observation,
            jobContext: {
              jobTitle: session.job.title,
              companyName: session.job.company,
              location: session.job.location,
              jobDescription: String(session.job.jobDescription || '').slice(0, 3500),
            },
            history: (session.aiDecisions || []).slice(-8).map((d) => ({
              step: d.step,
              pagePurpose: d.pagePurpose,
              nextAction: d.nextAction,
              targetLabel: d.targetLabel,
              stepFingerprint: d.stepFingerprint || '',
            })),
          });
          if (decisionRes?.ok && decisionRes.data?.decision) {
            aiDecision = decisionRes.data.decision;
            await recordDecision(aiDecision, stepFpEarly);
          }
        } catch {
          // Graceful fallback to deterministic safety rules if AI endpoint is unavailable.
        }
      }

      if (aiDecision?.nextAction === 'stop_unsupported') {
        return emit({
          stage: AGENT_STAGES.UNSUPPORTED,
          pauseReason: 'unsupported',
          message: aiDecision.reason || 'This application requires manual completion.',
        });
      }
      if (aiDecision?.nextAction === 'pause_captcha') {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
          pauseReason: 'captcha',
          message: aiDecision.reason || 'Complete verification on the page, then click Resume.',
        });
      }
      if (aiDecision?.nextAction === 'pause_login') {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_LOGIN,
          pauseReason: 'login_required',
          message: aiDecision.reason || 'Sign in on the page, then click Resume.',
        });
      }

      // STEP 4 — If no application form yet, locate and click safe Apply entry button
      if (!state.hasApplicationForm) {
        if (session.entryHops >= MAX_ENTRY_HOPS) {
          return emit({
            stage: AGENT_STAGES.WAITING_FOR_USER_INFO,
            pauseReason: 'form_not_found',
            message:
              'Could not open the application form automatically. Open the form manually on the page, then click Resume.',
          });
        }

        await emit({
          stage: AGENT_STAGES.FINDING_FORM,
          message: 'Finding application form...',
        });
        const applyRes = await sendMessageFn(tabId, {
          type: EXTENSION_MESSAGES.AGENT_CLICK_APPLY,
        });

        if (!applyRes?.ok) {
          return emit({
            stage: AGENT_STAGES.PAUSED,
            pauseReason: applyRes?.reason || 'apply_not_found',
            message:
              applyRes?.message || 'Open the application form manually on the page, then click Resume.',
          });
        }

        await emit({ entryHops: session.entryHops + 1 });

        if (applyRes.action === 'navigate_url' && applyRes.targetUrl && chromeApi?.tabs?.update) {
          await chromeApi.tabs.update(tabId, { url: applyRes.targetUrl, active: resolvedMode === AUTO_APPLY_MODES.ASSISTED });
          await waitTabFn(tabId);
        } else {
          await sleepFn(900);
          await waitTabFn(tabId);
        }
        continue;
      }

      // STEP 5 — Build autofill plan using shared Personal Answer Library + Answer Memory + Profile
      const fields = Array.isArray(state.scan?.fields) ? state.scan.fields : [];
      const hasFileField = fields.some((f) => f.type === 'file');
      const stepFp = state.scan?.stepInfo?.stepFingerprint || `step_${session.stepCount + 1}`;

      await emit({
        stage: AGENT_STAGES.FILLING_DETAILS,
        message: 'Filling details from profile, Answer Memory & library...',
        requiresFileUpload: session.requiresFileUpload || hasFileField,
      });

      const personalLibrary = await Promise.resolve()
        .then(() => fetchLibraryFn())
        .catch(() => null);

      const hasMultiEntries = Boolean(
        (profile?.education?.length || 0) > 0 ||
        (profile?.experience?.length || 0) + (profile?.internships?.length || 0) > 0 ||
        (profile?.projects?.length || 0) > 0 ||
        (profile?.certifications?.length || 0) > 0
      );

      let plan = buildAutofillPlan({
        fields,
        profile,
        answerMemories,
        personalLibrary,
        jobContext: {
          jobTitle: session.job?.title || '',
          companyName: session.job?.company || '',
          jobDescription: session.job?.jobDescription || '',
        },
        hasUploadedResume: Boolean(resume),
        deferRepeatableSections: hasMultiEntries,
      });

      const aiQuestions = allowAiAnswers ? selectEligibleAiQuestions(plan) : [];
      if (allowAiAnswers && aiQuestions.length > 0) {
        await emit({
          stage: AGENT_STAGES.ANSWERING_QUESTIONS,
          message: `Completing ${aiQuestions.length} application question${aiQuestions.length === 1 ? '' : 's'}...`,
        });
        const aiRes = await generateAiFn({
          questions: aiQuestions,
          jobContext: {
            jobTitle: session.job.title,
            companyName: session.job.company,
            location: session.job.location,
            jobDescription: session.job.jobDescription,
          },
        });
        if (aiRes?.ok && Array.isArray(aiRes.data?.answers)) {
          plan = mergeAiAnswersIntoPlan(plan, aiRes.data.answers);
        }
      }

      if (await checkCancelled()) return session;

      const payload = buildDirectAutofillPayload(plan, { allowAiAnswers });
      let stepFilled = 0;
      const stepFilledSummary = [];
      if (payload.length > 0) {
        const execRes = await execAutofillFn(tabId, payload);
        if (execRes?.ok) {
          const results = execRes.results || [];
          allResults.push(...results);
          for (const r of results) {
            if (r.verified && r.outcome === 'filled') {
              stepFilled += 1;
              stepFilledSummary.push({
                fieldId: r.fieldId,
                label: r.label || r.fieldId,
                verified: true,
              });
            }
          }
        }
      }

      // STEP 5b — Attempt verified resume upload (preserving job-specific resume isolation)
      const manualNotes = [];
      if (hasFileField && resume) {
        const docFields = findDocumentFields(fields);
        if (docFields.resumeUploadFields.length > 0 && uploadResumeFn) {
          await emit({
            stage: AGENT_STAGES.UPLOADING_RESUME,
            message: 'Uploading resume...',
          });
          const jobCtxId = createJobContextId({
            url: currentUrl,
            jobTitle: session.job?.title || '',
            companyName: session.job?.company || '',
            tabId,
          });
          const uploadOutcome = await uploadResumeFn({
            userId,
            jobContextId: jobCtxId,
            originalResume: resume,
            targetTabId: tabId,
            resumeUploadFields: docFields.resumeUploadFields,
            downloadOriginal: deps.downloadOriginal || downloadResumeFile,
            downloadJobSpecific: deps.downloadJobSpecific || downloadOptimizedResumePdf,
            uploadFile: deps.uploadFile || uploadFileOnTab,
          }).catch(() => null);

          if (uploadOutcome?.verified) {
            stepFilledSummary.push({
              fieldId: 'resume_upload',
              label: `Resume (${uploadOutcome.fileName})`,
              verified: true,
            });
          } else {
            manualNotes.push(
              `Attach your saved resume (${resume.originalFileName || 'Resume.pdf'}) manually on the page.`
            );
          }
        } else {
          manualNotes.push(
            'Attach your saved resume file manually on the page (if blocked by browser security).'
          );
        }
      }

      // STEP 5c — Dynamically expand & populate repeatable sections when profile has entries
      if (hasMultiEntries && !(await checkCancelled()) && (deps.executeRepeatableSections || typeof chromeApi?.runtime?.id === 'string')) {
        const execRepFn = deps.executeRepeatableSections || executeRepeatableSectionsOnTab;
        await execRepFn(tabId, profile).catch(() => null);
      }

      // STEP 7 (per step) — Verify actual webpage state after filling
      await emit({
        stage: AGENT_STAGES.VERIFYING,
        message: 'Verifying application fields...',
      });
      const verifiedState = await sendMessageFn(tabId, {
        type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
      });

      const validationErrors = verifiedState?.validation?.invalidFields || [];
      const emptyRequired = verifiedState?.validation?.emptyRequired || [];
      if (emptyRequired.length > 0) {
        manualNotes.push(`Required fields still empty: ${emptyRequired.slice(0, 4).join(', ')}`);
      }
      if (validationErrors.length > 0) {
        manualNotes.push(`Check validation on: ${validationErrors.slice(0, 3).join(', ')}`);
      }

      const nextFilledTotal = session.filledTotal + stepFilled;
      const nextCompletedSteps = [
        ...session.completedSteps,
        {
          stepNumber: session.stepCount + 1,
          label: state.scan?.stepInfo?.stepLabel || `Step ${session.stepCount + 1}`,
          filledCount: stepFilled,
        },
      ];
      const nextFilledValues = [...(session.filledValues || []), ...stepFilledSummary].slice(-100);

      await emit({
        stepCount: session.stepCount + 1,
        filledTotal: nextFilledTotal,
        filledValues: nextFilledValues,
        completedSteps: nextCompletedSteps,
        manualItems: manualNotes,
        verificationStatus: validationErrors.length > 0 ? 'validation_errors' : 'verified',
      });

      // STEP 8 — Stop STRICTLY before final Submit/Apply control
      const activeControls = verifiedState?.controls || state.controls;
      const isFinalStep =
        Boolean(verifiedState?.isFinalReviewStep) ||
        (Boolean(activeControls?.hasSubmitControl) && !activeControls?.hasNextControl);

      if (isFinalStep || !activeControls?.hasNextControl) {
        await saveHistoryFn(
          buildApplicationRecord({
            userId,
            workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
            url: currentUrl,
            companyName: session.job.company,
            jobTitle: session.job.title,
            location: session.job.location,
            status: APPLICATION_STATUS.READY_TO_REVIEW,
            resume,
            plan,
            fillResults: allResults,
          })
        );
        return emit({
          stage: AGENT_STAGES.READY_FOR_REVIEW,
          pauseReason: 'awaiting_user_submission',
          verificationStatus: validationErrors.length > 0 ? 'needs_review' : 'verified',
          message:
            nextFilledTotal > 0
              ? `Ready for final review — ${nextFilledTotal} field${nextFilledTotal === 1 ? '' : 's'} verified. Review on the page and click Submit manually.`
              : 'Ready for final review. Complete any remaining items on the page and click Submit manually.',
        });
      }

      // Loop prevention: never repeat the same (url, stepFingerprint, next) action signature
      const actionSig = `${currentUrl}|${stepFp}|click_next`;
      if (
        session.clickedNextFingerprints.includes(stepFp) ||
        (session.actionSignatures || []).includes(actionSig)
      ) {
        return emit({
          stage: AGENT_STAGES.READY_FOR_REVIEW,
          pauseReason: 'awaiting_user_submission',
          message: 'Stopped to avoid repeating the same step. Review the page and continue manually.',
        });
      }

      if (validationErrors.length > 0) {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_USER_INFO,
          pauseReason: 'validation_errors',
          verificationStatus: 'validation_errors',
          message: `Waiting for review — fix validation error(s) before continuing: ${validationErrors.slice(0, 3).join(', ')}.`,
        });
      }

      // STEP 6 — Advance safely to the next step
      await emit({
        stage: AGENT_STAGES.NEXT_STEP,
        message: 'Processing next step...',
        clickedNextFingerprints: [...session.clickedNextFingerprints, stepFp],
        actionSignatures: [...(session.actionSignatures || []), actionSig].slice(-40),
      });

      const nextRes = await sendMessageFn(tabId, {
        type: EXTENSION_MESSAGES.AGENT_CLICK_NEXT,
      });

      if (!nextRes?.ok) {
        return emit({
          stage: AGENT_STAGES.READY_FOR_REVIEW,
          pauseReason: 'awaiting_user_submission',
          message: nextRes?.message || 'Review this step and click Next manually.',
        });
      }

      const transition = await waitTransitionFn(tabId, stepFp, { timeoutMs: 4500 });
      if (!transition?.changed) {
        await sleepFn(700);
      }
    }

    return emit({
      stage: AGENT_STAGES.READY_FOR_REVIEW,
      pauseReason: 'awaiting_user_submission',
      message: `Completed ${session.stepCount} steps (${session.filledTotal} fields verified). Review and submit manually.`,
    });
  } catch (error) {
    await saveHistoryFn(
      buildApplicationRecord({
        userId,
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
        url: session.currentUrl || session.job?.url || '',
        companyName: session.job?.company || '',
        jobTitle: session.job?.title || '',
        location: session.job?.location || '',
        status: APPLICATION_STATUS.NEEDS_ATTENTION,
        resume,
        plan: [],
        fillResults: [],
      })
    ).catch(() => {});
    return emit({
      stage: AGENT_STAGES.ERROR,
      message: error?.message || 'An unexpected error occurred during automation.',
    });
  } finally {
    releaseTaskLock(resolvedTaskId);
  }
}
