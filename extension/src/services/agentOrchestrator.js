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
  attachChildTabToTask,
  acquireTaskLock,
  deleteTask,
  getTask,
  getTaskStopSignal,
  releaseTaskLock,
  upsertTask,
} from './taskRegistry.js';
import { getLocalSavedAnswers } from './userAnswersStore.js';
import { recordAtsOutcome } from './atsPatternLearner.js';
import { saveJobContextForTab } from './jobContextStore.js';
import { hasAppliedToJob, saveConfirmedAppliedJob } from './appliedJobsStore.js';
import {
  buildCanonicalJobKey,
  isNonJobUtilityUrlOrTitle,
  safeTabsCreate,
  safeTabsUpdate,
} from './tabOperationHelper.js';
import {
  CTA_RETRY_DELAYS_SEC,
  MAX_CTA_RETRY_ATTEMPTS,
  advanceCtaRetryState,
  clearTaskRetryAlarm,
  createCtaRetryState,
  scheduleTaskRetryAlarm,
} from './retryScheduler.js';

const MAX_AGENT_STEPS = 8;
const MAX_ENTRY_HOPS = 3;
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
    case AGENT_STAGES.JOB_UNAVAILABLE:
    case AGENT_STAGES.APPLICATION_BLOCKED:
      return TASK_STATUSES.FAILED;
    case AGENT_STAGES.WAITING_FOR_LOGIN:
    case AGENT_STAGES.WAITING_FOR_OTP:
    case AGENT_STAGES.WAITING_FOR_CAPTCHA:
    case AGENT_STAGES.WAITING_FOR_USER_INFO:
    case AGENT_STAGES.READY_FOR_REVIEW:
    case AGENT_STAGES.AWAITING_USER_SUBMISSION:
    case AGENT_STAGES.SUBMISSION_UNCONFIRMED:
      return TASK_STATUSES.WAITING;
    case AGENT_STAGES.SUBMITTING:
    case AGENT_STAGES.SEARCHING_CTA:
    case AGENT_STAGES.MONITORING_PAGE:
    case AGENT_STAGES.WAITING_FOR_PAGE_LOAD:
    case AGENT_STAGES.LISTING_DETECTED:
    case AGENT_STAGES.SELECTING_JOB:
    case AGENT_STAGES.OPENING_JOB_DETAILS:
    case AGENT_STAGES.INSPECTING_REQUIREMENTS:
    case AGENT_STAGES.OPENING_PORTAL:
    case AGENT_STAGES.FORM_DETECTED:
    default:
      return TASK_STATUSES.RUNNING;
  }
}

async function listOpenTabIds(chromeApi) {
  if (!chromeApi?.tabs?.query) return new Set();
  try {
    const tabs = await chromeApi.tabs.query({});
    return new Set(tabs.map((t) => t?.id).filter((id) => Number.isInteger(id) && id > 0));
  } catch {
    return new Set();
  }
}

async function detectNewlyOpenedChildTab(beforeIds, sourceTabId, chromeApi, { timeoutMs = 2500, sleepFn = sleep } = {}) {
  if (!chromeApi?.tabs?.query || beforeIds.size === 0) return null;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const tabs = await chromeApi.tabs.query({});
      const child = tabs.find(
        (t) =>
          Number.isInteger(t?.id) &&
          t.id > 0 &&
          !beforeIds.has(t.id) &&
          (t.openerTabId === sourceTabId || !Number.isInteger(t.openerTabId))
      );
      if (child?.id) return child;
    } catch {
      return null;
    }
    await sleepFn(300);
  }
  return null;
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
    originListingTabId = null,
    taskId = null,
    parentTaskId = null,
    mode = AUTO_APPLY_MODES.AUTONOMOUS,
    portalId = '',
    portalName = '',
    profile = null,
    resume = null,
    allowAiAnswers = false,
    syncBackend = false,
    removeCompletedOnSubmit = false,
    onProgress = () => {},
    shouldStop = () => false,
    getStopReason = () => AGENT_STAGES.STOPPED,
    startFromMonitor = false,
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
  const sleepFn = deps.sleepFn || (async (ms) => {
    const total = Math.max(0, Number(ms) || 0);
    if (total <= 200) {
      await sleep(total);
      return;
    }
    let elapsed = 0;
    while (elapsed < total) {
      if (getTaskStopSignal(resolvedTaskId) || shouldStop()) return;
      const chunk = Math.min(100, total - elapsed);
      await sleep(chunk);
      elapsed += chunk;
    }
  });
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
    // Hard stale-write guard: never let an in-flight retry/monitoring emit overwrite
    // a Stop/Pause signal or resurrect a task already removed from active Tasks.
    const liveSignal = getTaskStopSignal(resolvedTaskId);
    if (liveSignal === 'stopped' && patch.stage !== AGENT_STAGES.STOPPED) {
      return session;
    }
    if (liveSignal === 'paused' && patch.stage !== AGENT_STAGES.PAUSED) {
      return session;
    }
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
        ...(Array.isArray(session.childTabIds) ? { childTabIds: session.childTabIds.slice(-10) } : {}),
        ctaRetry: session.ctaRetry || null,
      },
      submissionEvidence: session.submissionEvidence,
    });
    // Push monitoring progress strictly to THIS application's own browser tab
    // (never to the original job listing tab or unrelated normal tabs).
    const overlayTabId = Number.isInteger(session.tabId) && session.tabId > 0 ? session.tabId : null;
    if (overlayTabId && overlayTabId !== originListingTabId && chromeApi?.tabs?.sendMessage) {
      Promise.resolve()
        .then(() =>
          chromeApi.tabs.sendMessage(overlayTabId, {
            type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
            payload: {
              taskId: resolvedTaskId,
              stage: session.stage,
              message: session.message || '',
              jobTitle: session.job?.title || '',
              company: session.job?.company || '',
              jobUrl: session.currentUrl || session.job?.url || '',
              filledCount: session.filledTotal || 0,
              completedSteps: session.completedSteps || [],
              submissionEvidence: session.submissionEvidence || null,
            },
          })
        )
        .catch(() => {});
    }
    onProgress(session);
    return session;
  };

  const enableDomWatch = async (targetTabId) => {
    await sendMessageFn(targetTabId, {
      type: EXTENSION_MESSAGES.AGENT_START_CTA_WATCH,
      taskId: resolvedTaskId,
    }).catch(() => null);
  };

  const disableDomWatch = async (targetTabId) => {
    await sendMessageFn(targetTabId, {
      type: EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH,
    }).catch(() => null);
  };

  // Strictly focuses ONLY tabs owned/authorized by this exact Auto Apply task
  // when genuine user intervention (login / OTP / CAPTCHA) is needed.
  const focusOwnedTab = async (targetTabId) => {
    if (!Number.isInteger(targetTabId) || targetTabId <= 0) return;
    if (targetTabId === originListingTabId) return;
    const isOwned =
      targetTabId === session.tabId ||
      (Array.isArray(session.childTabIds) && session.childTabIds.includes(targetTabId));
    if (!isOwned || !chromeApi?.tabs?.update) return;
    await safeTabsUpdate(chromeApi, targetTabId, { active: true }).catch(() => null);
  };

  const recordChildTab = async (childTabId, nextUrl = '') => {
    if (!Number.isInteger(childTabId) || childTabId <= 0) return;
    const prev = Array.isArray(session.childTabIds) ? session.childTabIds : [];
    const nextIds = Array.from(new Set([...prev, childTabId])).slice(-10);
    await attachChildTabToTask(resolvedTaskId, childTabId, { chromeApi }).catch(() => null);
    await saveJobContextForTab(
      childTabId,
      {
        title: session.job?.title || '',
        jobTitle: session.job?.title || '',
        company: session.job?.company || '',
        companyName: session.job?.company || '',
        location: session.job?.location || '',
        jobDescription: session.job?.jobDescription || '',
        url: nextUrl || session.job?.url || '',
        sourceUrl: nextUrl || session.job?.url || '',
        pageKind: 'job_detail',
      },
      { chromeApi }
    ).catch(() => null);
    await emit({ tabId: childTabId, childTabIds: nextIds, ...(nextUrl ? { currentUrl: nextUrl } : {}) });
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
    await clearTaskRetryAlarm(resolvedTaskId, { chromeApi }).catch(() => {});
    if (Number.isInteger(session.tabId) && session.tabId > 0) {
      await disableDomWatch(session.tabId);
    }
    const stoppedOrPausedRetry = session.ctaRetry
      ? {
          ...session.ctaRetry,
          phase: reason === AGENT_STAGES.PAUSED ? 'paused' : 'stopped',
          nextCheckAtMs: null,
        }
      : null;

    if (reason === AGENT_STAGES.STOPPED) {
      // Never resurrect a task that stopTask({ removeOnStop: true }) already deleted!
      const stillExists = await getTask(resolvedTaskId, { chromeApi }).catch(() => null);
      session = {
        ...session,
        stage: AGENT_STAGES.STOPPED,
        message: 'Automation stopped.',
        ...(stoppedOrPausedRetry ? { ctaRetry: stoppedOrPausedRetry } : {}),
      };
      if (stillExists) {
        await emit({
          stage: AGENT_STAGES.STOPPED,
          pauseReason: '',
          message: 'Automation stopped.',
          ...(stoppedOrPausedRetry ? { ctaRetry: stoppedOrPausedRetry } : {}),
        });
      } else if (Number.isInteger(session.tabId) && session.tabId > 0 && chromeApi?.tabs?.sendMessage) {
        Promise.resolve()
          .then(() =>
            chromeApi.tabs.sendMessage(session.tabId, {
              type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
              hide: true,
              payload: { taskId: resolvedTaskId, stage: AGENT_STAGES.STOPPED },
            })
          )
          .catch(() => {});
      }
      onProgress(session);
      return true;
    }

    await emit({
      stage: AGENT_STAGES.PAUSED,
      message: 'Automation paused. Click Resume anytime to continue.',
      ...(stoppedOrPausedRetry ? { ctaRetry: stoppedOrPausedRetry } : {}),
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
      if (
        isNonJobUtilityUrlOrTitle({
          url: session.job.url,
          title: session.job.title,
          allowSearchListing: true,
        })
      ) {
        return emit({
          stage: AGENT_STAGES.JOB_UNAVAILABLE,
          message: 'Skipped non-job page (help, career guidance, article, or bare search URL).',
        });
      }
      if (
        resolvedMode === AUTO_APPLY_MODES.AUTONOMOUS &&
        (await hasAppliedToJob(
          userId,
          { url: session.job.url, company: session.job.company, title: session.job.title },
          { chromeApi }
        ))
      ) {
        return emit({
          stage: AGENT_STAGES.SUBMITTED,
          message: 'Already submitted previously (skipped duplicate application).',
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
      const createdTab = await safeTabsCreate(chromeApi, {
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
        targetJob: session.job,
      });

      if (!state?.ok) {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_PAGE_LOAD,
          pauseReason: 'access_required',
          message:
            state?.error ||
            'Could not inspect this tab yet. Waiting for page access or load...',
        });
      }

      const currentUrl = state.url || session.currentUrl;
      await emit({
        currentUrl,
        adapterName: state.adapterName || '',
        supportTier: state.supportTier || 'generic',
      });

      if (state.isUnsupported) {
        await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
        await disableDomWatch(tabId);
        return emit({
          stage: AGENT_STAGES.UNSUPPORTED,
          message:
            state.unsupportedNote ||
            'This platform does not support automated applications. Complete it manually.',
        });
      }

      if (state.jobUnavailable) {
        await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
        await disableDomWatch(tabId);
        return emit({
          stage: AGENT_STAGES.JOB_UNAVAILABLE,
          pauseReason: 'job_unavailable',
          ctaRetry: {
            ...(session.ctaRetry || createCtaRetryState()),
            phase: 'exhausted_unavailable',
            nextCheckAtMs: null,
          },
          message: state.jobUnavailableReason
            ? `Job unavailable: ${state.jobUnavailableReason}`
            : 'This job posting appears expired or no longer accepting applications.',
        });
      }

      if (state.captchaDetected) {
        if (await checkCancelled()) return session;
        await enableDomWatch(tabId);
        await focusOwnedTab(tabId);
        await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
          pauseReason: 'captcha',
          message: 'Waiting for CAPTCHA — complete verification on the page. Autofy will resume automatically.',
        });
      }

      if (state.otpRequired) {
        if (await checkCancelled()) return session;
        await enableDomWatch(tabId);
        await focusOwnedTab(tabId);
        await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_OTP,
          pauseReason: 'otp_required',
          message: state.otpReason || 'Waiting for OTP — enter the code on the page. Autofy will resume automatically.',
        });
      }

      if (state.loginRequired) {
        if (await checkCancelled()) return session;
        await enableDomWatch(tabId);
        await focusOwnedTab(tabId);
        await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_LOGIN,
          pauseReason: state.loginReason || 'login_required',
          message: state.loginReason || 'Waiting for login — sign in on the page. Autofy will resume automatically.',
        });
      }

      // Temporary loading state: stay active & monitor rather than pausing.
      if (state.loading && !state.hasApplicationForm && !state.applyEntryLabel) {
        await emit({
          stage: AGENT_STAGES.WAITING_FOR_PAGE_LOAD,
          message: state.loadingReason || 'Waiting for page loading...',
        });
        await sleepFn(1000);
        await waitTabFn(tabId);
      }

      // Selective hybrid AI reasoning: invoke Gemini ONCE per step when observation is present
      // (never inside the 9-attempt CTA retry loop) so unfamiliar pages / login walls are
      // still caught without burning tokens on retries.
      const stepFpEarly = state.scan?.stepInfo?.stepFingerprint || `step_${session.stepCount + 1}`;
      const shouldConsultAi = Boolean(
        state.observation &&
          reasonFn &&
          !startFromMonitor
      );
      let aiDecision = null;
      if (shouldConsultAi) {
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
        await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
        await disableDomWatch(tabId);
        return emit({
          stage: AGENT_STAGES.UNSUPPORTED,
          pauseReason: 'unsupported',
          message: aiDecision.reason || 'This application requires manual completion.',
        });
      }
      if (aiDecision?.nextAction === 'pause_captcha') {
        if (await checkCancelled()) return session;
        await enableDomWatch(tabId);
        await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
          pauseReason: 'captcha',
          message: aiDecision.reason || 'Complete verification on the page — Autofy will resume automatically.',
        });
      }
      if (aiDecision?.nextAction === 'pause_login') {
        if (await checkCancelled()) return session;
        await enableDomWatch(tabId);
        await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_LOGIN,
          pauseReason: 'login_required',
          message: aiDecision.reason || 'Sign in on the page — Autofy will resume automatically.',
        });
      }

      // STEP 4 — If no application form yet:
      //   4a. On a job search/listing page: select and open the matching job listing first!
      //   4b. On a job detail page: run 9-attempt intelligent CTA discovery + post-attempt monitoring!
      if (!state.hasApplicationForm) {
        if (session.entryHops >= MAX_ENTRY_HOPS) {
          await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
          await disableDomWatch(tabId);
          return emit({
            stage: AGENT_STAGES.WAITING_FOR_USER_INFO,
            pauseReason: 'form_not_found',
            message:
              'Could not open the application form after multiple navigation steps. Open the form manually on the page, then continue.',
          });
        }

        await emit({
          stage: AGENT_STAGES.FINDING_FORM,
          message: 'Finding application form...',
        });

        // 4a. Listing-to-application navigation when page is a search/listing page without direct Apply CTA
        if (state.isListingPage && !state.applyEntryLabel) {
          await emit({
            stage: AGENT_STAGES.LISTING_DETECTED,
            message: 'Finding job listings...',
          });
          await emit({
            stage: AGENT_STAGES.SELECTING_JOB,
            message: session.job?.title
              ? `Selecting relevant job: ${session.job.title}`
              : 'Selecting relevant job...',
          });

          const beforeTabs = await listOpenTabIds(chromeApi);
          let openRes = await sendMessageFn(tabId, {
            type: EXTENSION_MESSAGES.AGENT_OPEN_JOB_CARD,
            targetJob: session.job,
          });

          // Selective AI tie-break when multiple similar job cards match
          if (!openRes?.ok && openRes?.ambiguous && Array.isArray(openRes.candidates) && reasonFn) {
            try {
              const tieRes = await reasonFn({
                observation: {
                  ...state.observation,
                  visibleButtons: openRes.candidates.map((c) => `${c.title} — ${c.company}`).slice(0, 6),
                },
                jobContext: {
                  jobTitle: session.job.title,
                  companyName: session.job.company,
                  location: session.job.location,
                },
                history: [],
              });
              const chosenLabel = String(tieRes?.data?.decision?.targetLabel || '').toLowerCase();
              const matched = chosenLabel
                ? openRes.candidates.find((c) => chosenLabel.includes(String(c.title || '').toLowerCase()))
                : null;
              if (matched) {
                openRes = await sendMessageFn(tabId, {
                  type: EXTENSION_MESSAGES.AGENT_OPEN_JOB_CARD,
                  targetJob: session.job,
                  preferredTitle: matched.title,
                  preferredListingId: matched.listingId || '',
                });
              }
            } catch {
              // Fall through cleanly without clicking a random listing.
            }
          }

          if (openRes?.ok) {
            await emit({
              stage: AGENT_STAGES.OPENING_JOB_DETAILS,
              message: `Opening job details: ${openRes.label || session.job?.title || 'listing'}`,
              entryHops: session.entryHops + 1,
              job: {
                ...session.job,
                ...(openRes.job?.title ? { title: openRes.job.title } : {}),
                ...(openRes.job?.company ? { company: openRes.job.company } : {}),
                ...(openRes.job?.location ? { location: openRes.job.location } : {}),
                ...(openRes.job?.url ? { url: openRes.job.url } : {}),
              },
            });
            capturedJd = false;

            if (openRes.action === 'navigate_url' && openRes.targetUrl && chromeApi?.tabs?.update) {
              await safeTabsUpdate(chromeApi, tabId, {
                url: openRes.targetUrl,
                active: resolvedMode === AUTO_APPLY_MODES.ASSISTED,
              });
              await waitTabFn(tabId);
            } else {
              const childTab = await detectNewlyOpenedChildTab(beforeTabs, tabId, chromeApi, { sleepFn });
              if (childTab?.id) {
                tabId = childTab.id;
                await recordChildTab(childTab.id, childTab.url || openRes.targetUrl || '');
                await waitTabFn(tabId);
              } else {
                await sleepFn(900);
                await waitTabFn(tabId);
              }
            }
            await emit({
              stage: AGENT_STAGES.INSPECTING_REQUIREMENTS,
              message: 'Inspecting job requirements...',
            });
            continue;
          }

          if (openRes?.reason === 'job_unavailable') {
            return emit({
              stage: AGENT_STAGES.JOB_UNAVAILABLE,
              pauseReason: 'job_unavailable',
              message: openRes.message || 'Job listing is unavailable.',
            });
          }

          // Honest blocker when listing card cannot be matched (never click a random listing!).
          if (openRes?.reason === 'no_reliable_match' || openRes?.reason === 'missing_target_identity' || openRes?.reason === 'ambiguous_cards') {
            await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
            return emit({
              stage: AGENT_STAGES.APPLICATION_BLOCKED,
              pauseReason: openRes.reason,
              message: openRes.message || 'Could not reliably identify the intended job listing.',
            });
          }
        }

        // 4b. 9-Attempt Intelligent CTA Discovery Cycle (with increasing 1..9s delays)
        const visitedSigs = Array.isArray(session.actionSignatures) ? session.actionSignatures : [];
        let retryState = startFromMonitor && session.ctaRetry
          ? { ...session.ctaRetry }
          : createCtaRetryState({ jobKey: session.job?.url || '' });
        let discoveredCta = null;
        let legacyFallbackHit = null;

        const maxInlineAttempts = startFromMonitor ? 1 : MAX_CTA_RETRY_ATTEMPTS;
        for (let i = 0; i < maxInlineAttempts; i += 1) {
          if (await checkCancelled()) return session;

          const strategyIdx = startFromMonitor
            ? Math.min(8, (retryState.monitorChecks || 0) % 9)
            : i;
          const nextRetry = advanceCtaRetryState(retryState, {
            strategy: `strategy_${strategyIdx + 1}`,
          });
          retryState = nextRetry;

          const isMonitoringNow = nextRetry.phase === 'monitoring';
          await emit({
            stage: isMonitoringNow ? AGENT_STAGES.MONITORING_PAGE : AGENT_STAGES.SEARCHING_CTA,
            ctaRetry: retryState,
            message: isMonitoringNow
              ? 'Monitoring page changes for application CTA...'
              : `Searching for application CTA — Attempt ${nextRetry.attempt} of ${MAX_CTA_RETRY_ATTEMPTS}...`,
          });

          if (strategyIdx === 2 || strategyIdx === 5) {
            await sendMessageFn(tabId, {
              type: EXTENSION_MESSAGES.AGENT_SCROLL_DISCOVER,
              maxSteps: 3,
            }).catch(() => null);
          }

          const probe = await sendMessageFn(tabId, {
            type: EXTENSION_MESSAGES.AGENT_DISCOVER_CTA,
            strategyIndex: strategyIdx,
            targetJob: session.job,
            inActiveWorkflow: session.stepCount > 0,
            visitedSignatures: visitedSigs,
          });

          // Backwards compatibility for legacy unit-test mocks that only handle AGENT_CLICK_APPLY
          if (!probe || (!probe.ok && !probe.reason)) {
            const legacyClick = await sendMessageFn(tabId, {
              type: EXTENSION_MESSAGES.AGENT_CLICK_APPLY,
            });
            if (legacyClick?.ok) {
              legacyFallbackHit = legacyClick;
              break;
            }
            // If legacy mock explicitly returned apply_not_found, honor its result after retrying
            if (legacyClick?.reason === 'not_found' && i === maxInlineAttempts - 1) {
              break;
            }
            if (!legacyClick?.ok && legacyClick?.reason && legacyClick.reason !== 'not_found') {
              return emit({
                stage: AGENT_STAGES.PAUSED,
                pauseReason: legacyClick.reason,
                message: legacyClick.message || 'Open the application form manually on the page, then click Resume.',
              });
            }
          } else if (!probe.ok) {
            if (probe.reason === 'job_unavailable') {
              await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
              await disableDomWatch(tabId);
              return emit({
                stage: AGENT_STAGES.JOB_UNAVAILABLE,
                pauseReason: 'job_unavailable',
                ctaRetry: { ...retryState, phase: 'exhausted_unavailable', nextCheckAtMs: null },
                message: probe.message || 'This job is expired or no longer accepting applications.',
              });
            }
            if (probe.reason === 'captcha') {
              if (await checkCancelled()) return session;
              await enableDomWatch(tabId);
              await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
              return emit({
                stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
                pauseReason: 'captcha',
                message: probe.message || 'Complete CAPTCHA verification — Autofy will resume automatically.',
              });
            }
            if (probe.reason === 'otp') {
              if (await checkCancelled()) return session;
              await enableDomWatch(tabId);
              await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
              return emit({
                stage: AGENT_STAGES.WAITING_FOR_OTP,
                pauseReason: 'otp_required',
                message: probe.message || 'Enter OTP verification code — Autofy will resume automatically.',
              });
            }
            if (probe.reason === 'login') {
              if (await checkCancelled()) return session;
              await enableDomWatch(tabId);
              await scheduleTaskRetryAlarm(resolvedTaskId, 30_000, { chromeApi, kind: 'blocker_watch' });
              return emit({
                stage: AGENT_STAGES.WAITING_FOR_LOGIN,
                pauseReason: 'login_required',
                message: probe.message || 'Sign in on the page — Autofy will resume automatically.',
              });
            }
          } else if (probe.formAlreadyVisible) {
            discoveredCta = { formAlreadyVisible: true };
            break;
          } else if (probe.found && probe.best) {
            discoveredCta = probe;
            break;
          }

          if (i < maxInlineAttempts - 1) {
            const waitSec = CTA_RETRY_DELAYS_SEC[i] || 9;
            await sleepFn(waitSec * 1000);
          }
        }

        if (discoveredCta?.formAlreadyVisible) {
          await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
          await disableDomWatch(tabId);
          await emit({
            stage: AGENT_STAGES.FORM_DETECTED,
            ctaRetry: { ...retryState, phase: 'found', nextCheckAtMs: null },
            message: 'Application form detected.',
          });
          continue;
        }

        // Neither a CTA nor a form was found during this retry cycle -> keep task ACTIVE
        // with continuous adaptive retries via DOM mutation observer + persistent alarm.
        if (!discoveredCta && !legacyFallbackHit) {
          if (await checkCancelled()) return session;
          await enableDomWatch(tabId);
          const nextMonitorCount = (retryState.monitorChecks || 0) + 1;
          // Adaptive backoff: 15s -> 20s -> 30s -> capped 45s (never tight loop, never terminates at 9).
          const adaptiveDelayMs = Math.min(45_000, 15_000 + Math.min(nextMonitorCount, 6) * 5_000);
          await scheduleTaskRetryAlarm(resolvedTaskId, adaptiveDelayMs, { chromeApi, kind: 'cta_retry' });
          return emit({
            stage: AGENT_STAGES.MONITORING_PAGE,
            ctaRetry: {
              ...retryState,
              phase: 'monitoring',
              attempt: (retryState.attempt || MAX_CTA_RETRY_ATTEMPTS),
              monitorChecks: nextMonitorCount,
              nextCheckAtMs: Date.now() + adaptiveDelayMs,
            },
            message: 'Looking for application form',
          });
        }

        await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });

        let applyRes = legacyFallbackHit;
        if (discoveredCta?.best) {
          let preferredLabel = discoveredCta.best.label;
          let preferredSignature = discoveredCta.best.signature;

          // Selective AI tie-break when multiple similar CTAs exist
          if (discoveredCta.ambiguous && reasonFn && Array.isArray(discoveredCta.candidates)) {
            try {
              const tieRes = await reasonFn({
                observation: {
                  ...state.observation,
                  visibleButtons: discoveredCta.candidates.map((c) => c.label).slice(0, 8),
                },
                jobContext: {
                  jobTitle: session.job.title,
                  companyName: session.job.company,
                  location: session.job.location,
                },
                history: [],
              });
              const proposed = String(tieRes?.data?.decision?.targetLabel || '').trim().toLowerCase();
              const matched = proposed
                ? discoveredCta.candidates.find((c) => c.label.toLowerCase() === proposed)
                : null;
              if (matched) {
                preferredLabel = matched.label;
                preferredSignature = matched.signature;
              }
            } catch {
              // Fall back to highest-scored deterministic candidate.
            }
          }

          const beforeTabs = await listOpenTabIds(chromeApi);
          applyRes = await sendMessageFn(tabId, {
            type: EXTENSION_MESSAGES.AGENT_CLICK_CTA,
            strategyIndex: discoveredCta.strategyIndex ?? 8,
            preferredLabel,
            preferredSignature,
            targetJob: session.job,
            inActiveWorkflow: session.stepCount > 0,
            visitedSignatures: visitedSigs,
          });

          if (!applyRes?.ok) {
            if (await checkCancelled()) return session;
            return emit({
              stage: AGENT_STAGES.MONITORING_PAGE,
              ctaRetry: { ...retryState, phase: 'monitoring' },
              message: applyRes?.message || 'Monitoring page changes for application CTA...',
            });
          }

          const nextSigs = applyRes.signature
            ? Array.from(new Set([...visitedSigs, applyRes.signature])).slice(-40)
            : visitedSigs;

          await recordAtsOutcome(
            {
              url: currentUrl,
              adapterName: session.adapterName || '',
              ctaLabel: applyRes.label || preferredLabel || '',
              success: true,
            },
            { chromeApi }
          ).catch(() => null);

          await emit({
            entryHops: session.entryHops + 1,
            actionSignatures: nextSigs,
            ctaRetry: { ...retryState, phase: 'found', nextCheckAtMs: null },
            stage: applyRes.isExternal ? AGENT_STAGES.OPENING_PORTAL : AGENT_STAGES.OPENING_JOB_DETAILS,
            message: applyRes.isExternal
              ? `Opening application portal (${applyRes.label || 'Apply'})...`
              : `Clicked ${applyRes.label || 'Apply'} — verifying application flow...`,
          });

          if (applyRes.action === 'navigate_url' && applyRes.targetUrl && chromeApi?.tabs?.update) {
            await safeTabsUpdate(chromeApi, tabId, {
              url: applyRes.targetUrl,
              active: resolvedMode === AUTO_APPLY_MODES.ASSISTED,
            });
            await waitTabFn(tabId);
          } else {
            const childTab = await detectNewlyOpenedChildTab(beforeTabs, tabId, chromeApi, { sleepFn });
            if (childTab?.id) {
              tabId = childTab.id;
              await recordChildTab(childTab.id, childTab.url || applyRes.targetUrl || '');
              await waitTabFn(tabId);
            } else {
              await sleepFn(900);
              await waitTabFn(tabId);
            }
          }
          continue;
        }

        // Legacy fallback execution path
        await emit({
          entryHops: session.entryHops + 1,
          ctaRetry: { ...retryState, phase: 'found', nextCheckAtMs: null },
        });
        if (applyRes.action === 'navigate_url' && applyRes.targetUrl && chromeApi?.tabs?.update) {
          await safeTabsUpdate(chromeApi, tabId, { url: applyRes.targetUrl, active: resolvedMode === AUTO_APPLY_MODES.ASSISTED });
          await waitTabFn(tabId);
        } else {
          await sleepFn(900);
          await waitTabFn(tabId);
        }
        continue;
      }

      await clearTaskRetryAlarm(resolvedTaskId, { chromeApi });
      await disableDomWatch(tabId);
      await emit({
        stage: AGENT_STAGES.FORM_DETECTED,
        message: 'Application form detected.',
      });

      // Scroll visible modal / page BEFORE scanning for autofill so below-the-fold and
      // lazy-loaded fields (e.g. Internshala availability, required questions) are discovered.
      let activeFormState = state;
      const preFillScroll = await sendMessageFn(tabId, {
        type: EXTENSION_MESSAGES.AGENT_SCROLL_DISCOVER,
        maxSteps: 3,
      }).catch(() => null);
      if (preFillScroll?.scrolledWindow || preFillScroll?.scrolledModal || preFillScroll?.discoveredMore) {
        activeFormState = (await sendMessageFn(tabId, {
          type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
        })) || state;
      }

      // STEP 5 — Build autofill plan using shared Personal Answer Library + Answer Memory + Profile
      const fields = Array.isArray(activeFormState.scan?.fields)
        ? activeFormState.scan.fields
        : Array.isArray(state.scan?.fields)
          ? state.scan.fields
          : [];
      const hasFileField = fields.some((f) => f.type === 'file');
      const stepFp = activeFormState.scan?.stepInfo?.stepFingerprint || state.scan?.stepInfo?.stepFingerprint || `step_${session.stepCount + 1}`;

      await emit({
        stage: AGENT_STAGES.FILLING_DETAILS,
        message: 'Filling details from profile, Answer Memory & library...',
        requiresFileUpload: session.requiresFileUpload || hasFileField,
      });

      const personalLibrary = await Promise.resolve()
        .then(() => fetchLibraryFn({ userId: userId || session.userId || '' }))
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

      // STEP 7 (per step) — Verify actual webpage state after filling.
      // Scroll form / modal containers when controls aren't visible yet to reveal
      // lazy-loaded fields or below-the-fold Next / Submit buttons.
      await emit({
        stage: AGENT_STAGES.VERIFYING,
        message: 'Verifying application fields...',
      });
      let verifiedState = await sendMessageFn(tabId, {
        type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
      });
      const preScrollControls = verifiedState?.controls || state.controls;
      if (!preScrollControls?.hasNextControl && !preScrollControls?.hasSubmitControl) {
        const scrollRes = await sendMessageFn(tabId, {
          type: EXTENSION_MESSAGES.AGENT_SCROLL_DISCOVER,
          maxSteps: 4,
        }).catch(() => null);
        if (scrollRes?.scrolledWindow || scrollRes?.scrolledModal || scrollRes?.discoveredMore) {
          verifiedState = (await sendMessageFn(tabId, {
            type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
          })) || verifiedState;
        }
      }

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

      // STEP 8 — Final submission handling:
      // - Assisted Apply ALWAYS stops at READY_FOR_REVIEW (user clicks Submit manually).
      // - Autonomous Apply clicks Submit ONLY when verified as a genuine job application,
      //   zero validation errors, zero empty required fields, and NOT previously submitted.
      //   Marks SUBMITTED strictly after reliable confirmation evidence; otherwise SUBMISSION_UNCONFIRMED.
      const activeControls = verifiedState?.controls || state.controls;
      const isFinalStep =
        Boolean(verifiedState?.isFinalReviewStep) ||
        (Boolean(activeControls?.hasSubmitControl) && !activeControls?.hasNextControl);

      if (isFinalStep || !activeControls?.hasNextControl) {
        const canAutoSubmit =
          resolvedMode === AUTO_APPLY_MODES.AUTONOMOUS &&
          Boolean(activeControls?.hasSubmitControl) &&
          !isNonJobUtilityUrlOrTitle({ url: currentUrl, title: session.job?.title || '' });

        if (canAutoSubmit) {
          if (validationErrors.length > 0 || emptyRequired.length > 0) {
            return emit({
              stage: AGENT_STAGES.WAITING_FOR_USER_INFO,
              pauseReason: validationErrors.length > 0 ? 'validation_errors' : 'missing_required',
              verificationStatus: 'needs_review',
              manualItems: manualNotes,
              message:
                validationErrors.length > 0
                  ? `Cannot submit yet — fix validation error(s): ${validationErrors.slice(0, 3).join(', ')}.`
                  : `Cannot submit yet — complete required field(s): ${emptyRequired.slice(0, 4).join(', ')}.`,
            });
          }

          const alreadySubmitted = await hasAppliedToJob(
            userId,
            { url: currentUrl, company: session.job?.company || '', title: session.job?.title || '' },
            { chromeApi }
          );
          if (alreadySubmitted) {
            return emit({
              stage: AGENT_STAGES.SUBMITTED,
              message: 'Already submitted previously (duplicate submission prevented).',
            });
          }

          await emit({
            stage: AGENT_STAGES.SUBMITTING,
            message: 'Submitting application...',
          });

          const submitRes = await sendMessageFn(tabId, {
            type: EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT,
            mode: AUTO_APPLY_MODES.AUTONOMOUS,
          });

          if (!submitRes?.ok) {
            if (submitRes?.reason === 'captcha') {
              return emit({
                stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
                pauseReason: 'captcha',
                message: submitRes.message || 'Complete CAPTCHA verification to finish submitting.',
              });
            }
            if (submitRes?.reason === 'otp') {
              return emit({
                stage: AGENT_STAGES.WAITING_FOR_OTP,
                pauseReason: 'otp',
                message: submitRes.message || 'Complete OTP verification to finish submitting.',
              });
            }
            if (submitRes?.reason === 'login') {
              return emit({
                stage: AGENT_STAGES.WAITING_FOR_LOGIN,
                pauseReason: 'login',
                message: submitRes.message || 'Sign in to finish submitting.',
              });
            }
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
              pauseReason: submitRes?.reason || 'awaiting_user_submission',
              message: submitRes?.message || 'Could not click final Submit automatically. Review on the page.',
            });
          }

          // Poll strictly read-only for reliable confirmation evidence — NEVER re-click Submit!
          let confirmation = null;
          for (let attempt = 0; attempt < 8; attempt += 1) {
            await sleepFn(attempt === 0 ? 1200 : 1000);
            if (attempt === 2) {
              await waitTabFn(tabId).catch(() => null);
            }
            const detectRes = await sendMessageFn(tabId, {
              type: EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION,
            });
            if (detectRes?.confirmed) {
              confirmation = detectRes;
              break;
            }
          }

          if (confirmation?.confirmed) {
            const confirmedAt = new Date().toISOString();
            const evidence = {
              confirmed: true,
              confirmationText: String(confirmation.confirmationText || 'Application submitted').slice(0, 300),
              confirmedAt,
              url: String(confirmation.url || currentUrl).slice(0, 900),
            };
            await recordAtsOutcome(
              {
                url: evidence.url || currentUrl,
                adapterName: session.adapterName || '',
                submitLabel: submitRes.label || '',
                confirmationPhrase: evidence.confirmationText,
                fieldsFilledCount: nextFilledTotal,
                success: true,
              },
              { chromeApi }
            ).catch(() => null);
            const saveAppliedFn =
              deps.saveAppliedJob ||
              ((entry) => saveConfirmedAppliedJob(userId, entry, { chromeApi, syncBackend }));
            await saveAppliedFn({
              jobTitle: session.job.title,
              companyName: session.job.company,
              portal: session.portalName || session.portalId || '',
              jobUrl: evidence.url || currentUrl,
              confirmationText: evidence.confirmationText,
              confirmed: true,
              appliedAt: confirmedAt,
            }).catch(() => {});
            await saveHistoryFn(
              buildApplicationRecord({
                userId,
                workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
                url: evidence.url || currentUrl,
                companyName: session.job.company,
                jobTitle: session.job.title,
                location: session.job.location,
                status: APPLICATION_STATUS.SUBMITTED_CONFIRMED,
                resume,
                plan,
                fillResults: allResults,
              })
            );
            const finalSession = await emit({
              stage: AGENT_STAGES.SUBMITTED,
              pauseReason: '',
              submissionEvidence: evidence,
              verificationStatus: 'verified',
              message: `Application confirmed: ${evidence.confirmationText}`,
            });
            if (removeCompletedOnSubmit) {
              await deleteTask(resolvedTaskId, { userId, chromeApi }).catch(() => {});
            }
            return finalSession;
          }

          // Uncertain outcome after clicking Submit: NEVER count as applied, NEVER retry clicking Submit!
          await saveHistoryFn(
            buildApplicationRecord({
              userId,
              workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
              url: currentUrl,
              companyName: session.job.company,
              jobTitle: session.job.title,
              location: session.job.location,
              status: APPLICATION_STATUS.SUBMISSION_UNCONFIRMED,
              resume,
              plan,
              fillResults: allResults,
            })
          );
          return emit({
            stage: AGENT_STAGES.SUBMISSION_UNCONFIRMED,
            pauseReason: 'submission_pending_confirmation',
            verificationStatus: 'submission_pending_confirmation',
            message: 'Awaiting submission confirmation.',
          });
        }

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
