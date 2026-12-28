import { AGENT_STAGES, EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { buildAutofillPlan } from '../content/autofill/fieldMatcher.js';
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
  fetchAnswerMemories,
  generateApplicationAnswers,
} from './api.js';
import {
  APPLICATION_STATUS,
  buildApplicationRecord,
  saveApplicationRecord,
} from './applicationHistory.js';
import { executeAutofillOnTab } from './autofill.js';
import { ensureContentScript } from './formDetection.js';
import { waitForStepTransitionOnTab } from './multipageSession.js';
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
 * Runs the REAL Autonomous AI Job Application Agent end-to-end:
 * 1. Opens official job URL in Chrome (or resumes existing tab).
 * 2. Extracts full job description & preserves context.
 * 3. Checks login walls, CAPTCHAs, and unsupported platforms (pauses cleanly).
 * 4. Locates and clicks safe non-submit Apply entry buttons (never final Submit).
 * 5. Detects fields & fills using saved Profile, Resume, Answer Memory & grounded AI.
 * 6. Advances safe multi-step Next/Continue controls with strict loop prevention.
 * 7. Verifies actual DOM values and stops cleanly at Ready for Final Review.
 */
export async function runAutonomousApplication(
  {
    userId,
    job,
    existingSession = null,
    profile = null,
    resume = null,
    allowAiAnswers = false,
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
  const saveHistoryFn = deps.saveHistory || ((record) => saveApplicationRecord(userId, record));
  const waitTabFn = deps.waitForTabReady || ((tid) => waitForTabReady(tid, { chromeApi }));
  const sleepFn = deps.sleepFn || sleep;
  const saveSessionFn = deps.saveSession || ((s) => saveAgentSession(s, { chromeApi }));

  let session = existingSession
    ? { ...existingSession }
    : createAgentSession({ userId, job });

  const emit = async (patch = {}) => {
    session = { ...session, ...patch };
    await saveSessionFn(session);
    onProgress(session);
    return session;
  };

  const checkCancelled = async () => {
    if (!shouldStop()) return false;
    const reason = getStopReason() === AGENT_STAGES.PAUSED ? AGENT_STAGES.PAUSED : AGENT_STAGES.STOPPED;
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
    // STEP 1 — Open official job page (or reuse active tab on resume)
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
      const createdTab = await chromeApi.tabs.create({ url: session.job.url, active: true });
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

    // Fetch saved Answer Memory once for the entire run
    const answerMemories = await fetchMemoriesFn();
    let capturedJd = false;
    const allResults = [];

    // Main loop across entry navigation + multi-step form pages
    while (session.stepCount < MAX_AGENT_STEPS) {
      if (await checkCancelled()) return session;

      // STEP 2 — Extract complete job description once (preserve context across steps)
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
          message: state?.error || 'Could not inspect this tab. Grant site access or sign in, then click Resume.',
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
          message: state.unsupportedNote || 'This platform does not support automated applications. Complete it manually.',
        });
      }

      if (state.captchaDetected) {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_CAPTCHA,
          message: 'CAPTCHA or anti-bot check detected. Complete it on the page, then click Resume.',
        });
      }

      if (state.loginRequired) {
        return emit({
          stage: AGENT_STAGES.WAITING_FOR_LOGIN,
          message: state.loginReason || 'Sign in on the page, then click Resume.',
        });
      }

      // STEP 4 — If no application form yet, locate and click safe Apply entry button
      if (!state.hasApplicationForm) {
        if (session.entryHops >= MAX_ENTRY_HOPS) {
          return emit({
            stage: AGENT_STAGES.PAUSED,
            message: 'Could not open the application form automatically. Open the form manually on the page, then click Resume.',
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
            message: applyRes?.message || 'Open the application form manually on the page, then click Resume.',
          });
        }

        await emit({ entryHops: session.entryHops + 1 });

        if (applyRes.action === 'navigate_url' && applyRes.targetUrl && chromeApi?.tabs?.update) {
          await chromeApi.tabs.update(tabId, { url: applyRes.targetUrl, active: true });
          await waitTabFn(tabId);
        } else {
          await sleepFn(900);
          await waitTabFn(tabId);
        }
        continue;
      }

      // STEP 5 — Build autofill plan & fill current step
      const fields = Array.isArray(state.scan?.fields) ? state.scan.fields : [];
      const hasFileField = fields.some((f) => f.type === 'file');
      const stepFp = state.scan?.stepInfo?.stepFingerprint || `step_${session.stepCount + 1}`;

      await emit({
        stage: AGENT_STAGES.FILLING_DETAILS,
        message: 'Filling personal details...',
        requiresFileUpload: session.requiresFileUpload || hasFileField,
      });

      let plan = buildAutofillPlan({
        fields,
        profile,
        answerMemories,
        hasUploadedResume: Boolean(resume),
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
      if (payload.length > 0) {
        const execRes = await execAutofillFn(tabId, payload);
        if (execRes?.ok) {
          const results = execRes.results || [];
          allResults.push(...results);
          stepFilled = results.filter((r) => r.verified && r.outcome === 'filled').length;
        }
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
      const manualNotes = [];
      if (hasFileField) {
        manualNotes.push('Attach your saved resume file manually on the page (Chrome blocks silent local file uploads).');
      }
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

      await emit({
        stepCount: session.stepCount + 1,
        filledTotal: nextFilledTotal,
        completedSteps: nextCompletedSteps,
        manualItems: manualNotes,
      });

      // STEP 8 — Stop before final Submit/Apply control
      const activeControls = verifiedState?.controls || state.controls;
      const isFinalStep =
        Boolean(verifiedState?.isFinalReviewStep) ||
        (Boolean(activeControls?.hasSubmitControl) && !activeControls?.hasNextControl);

      if (isFinalStep || !activeControls?.hasNextControl) {
        await saveHistoryFn(
          buildApplicationRecord({
            userId,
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
          message:
            nextFilledTotal > 0
              ? `Ready for final review — ${nextFilledTotal} field${nextFilledTotal === 1 ? '' : 's'} verified. Review on the page and click Submit manually.`
              : 'Ready for final review. Complete any remaining items on the page and click Submit manually.',
        });
      }

      // Loop prevention: never click Next twice for the same step fingerprint
      if (session.clickedNextFingerprints.includes(stepFp)) {
        return emit({
          stage: AGENT_STAGES.READY_FOR_REVIEW,
          message: 'Stopped to avoid repeating the same step. Review the page and continue manually.',
        });
      }

      if (validationErrors.length > 0) {
        return emit({
          stage: AGENT_STAGES.READY_FOR_REVIEW,
          message: `Paused for review — fix validation error(s) before continuing: ${validationErrors.slice(0, 3).join(', ')}.`,
        });
      }

      // STEP 6 — Advance safely to the next step
      await emit({
        stage: AGENT_STAGES.NEXT_STEP,
        message: 'Processing next step...',
        clickedNextFingerprints: [...session.clickedNextFingerprints, stepFp],
      });

      const nextRes = await sendMessageFn(tabId, {
        type: EXTENSION_MESSAGES.AGENT_CLICK_NEXT,
      });

      if (!nextRes?.ok) {
        return emit({
          stage: AGENT_STAGES.READY_FOR_REVIEW,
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
      message: `Completed ${session.stepCount} steps (${session.filledTotal} fields verified). Review and submit manually.`,
    });
  } catch (error) {
    return emit({
      stage: AGENT_STAGES.ERROR,
      message: error?.message || 'An unexpected error occurred during automation.',
    });
  }
}
