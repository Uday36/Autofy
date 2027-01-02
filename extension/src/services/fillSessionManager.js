import {
  EXTENSION_MESSAGES,
  FILL_LIFECYCLE_STATES,
} from '../../../shared/constants.js';
import { buildAutofillPlan } from '../content/autofill/fieldMatcher.js';
import { deriveOriginFromUrl } from '../content/multipage/progressStore.js';
import {
  buildDirectAutofillPayload,
  mergeAiAnswersIntoPlan,
  selectEligibleAiQuestions,
} from '../popup/utils/fillWorkflow.js';
import {
  downloadOptimizedResumePdf,
  downloadResumeFile,
  fetchAnswerMemories,
  fetchCurrentResume,
  fetchProfile,
  generateApplicationAnswers,
} from './api.js';
import {
  findDocumentFields,
  runContextResumeUpload,
} from '../popup/utils/documentAutomation.js';
import { createJobContextId } from './jobDocumentStore.js';
import {
  executeAutofillOnTab,
  executeRepeatableSectionsOnTab,
  prepareFormScanOnTab,
  stopAutofillOnTab,
  uploadFileOnTab,
} from './autofill.js';
import { getLocalSavedAnswers } from './userAnswersStore.js';
import { loadPersonalLibrarySafe } from './personalLibraryClient.js';

export const FILL_SESSIONS_STORAGE_KEY = 'autofy_fill_sessions_v1';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_STORED_FILL_SESSIONS = 12;
const MAX_AUTO_STEPS = 12;
const TRANSITION_STABILITY_DELAY_MS = 650;

// In-process per-tab concurrency guards (never relied upon for durability).
const activeLocks = new Set();
const stopRequestedTabs = new Set();
let memorySessions = {};

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function generateSessionId(tabId) {
  return `fs_${tabId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function pruneSessions(rawMap = {}, nowMs = Date.now()) {
  const valid = Object.entries(rawMap || {}).filter(([, s]) => {
    if (!s || typeof s !== 'object' || !Number.isInteger(s.tabId)) return false;
    const ts = Number(s.updatedAtMs || Date.parse(s.updatedAt || ''));
    if (Number.isNaN(ts)) return false;
    return nowMs - ts <= SESSION_TTL_MS;
  });
  valid.sort(
    (a, b) =>
      Number(b[1].updatedAtMs || Date.parse(b[1].updatedAt || 0)) -
      Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );
  const kept = {};
  for (const [k, v] of valid.slice(0, MAX_STORED_FILL_SESSIONS)) {
    kept[k] = v;
  }
  return kept;
}

async function readAllSessions(chromeApi = getChromeApi()) {
  const area = chromeApi?.storage?.local;
  if (!area || typeof area.get !== 'function') {
    return pruneSessions(memorySessions);
  }
  try {
    const res = await area.get(FILL_SESSIONS_STORAGE_KEY);
    return pruneSessions(res?.[FILL_SESSIONS_STORAGE_KEY] || {});
  } catch {
    return {};
  }
}

async function writeAllSessions(map, chromeApi = getChromeApi()) {
  const pruned = pruneSessions(map);
  memorySessions = pruned;
  const area = chromeApi?.storage?.local;
  if (area && typeof area.set === 'function') {
    try {
      await area.set({ [FILL_SESSIONS_STORAGE_KEY]: pruned });
    } catch {
      // Ignore transient storage errors.
    }
  }
  return pruned;
}

function broadcastSessionUpdate(session, chromeApi = getChromeApi()) {
  if (!session || !chromeApi?.runtime?.sendMessage) return;
  try {
    const maybe = chromeApi.runtime.sendMessage({
      type: EXTENSION_MESSAGES.FILL_SESSION_UPDATED,
      tabId: session.tabId,
      session,
    });
    if (maybe && typeof maybe.catch === 'function') {
      maybe.catch(() => {});
    }
  } catch {
    // Side panel / popup may be closed — safe to ignore.
  }
}

export function __resetFillSessionsMemoryForTests() {
  activeLocks.clear();
  stopRequestedTabs.clear();
  memorySessions = {};
}

export function isTabFillRunning(tabId) {
  return activeLocks.has(tabId);
}

export async function getFillSession(
  tabId,
  { expectedUrl = '', userId = '', chromeApi = getChromeApi() } = {}
) {
  if (!Number.isInteger(tabId) || tabId <= 0) return null;
  const all = await readAllSessions(chromeApi);
  const session = all[String(tabId)] || null;
  if (!session) return null;
  if (userId && session.userId && session.userId !== String(userId)) {
    return null;
  }
  if (expectedUrl) {
    const expectedOrigin = deriveOriginFromUrl(expectedUrl);
    if (expectedOrigin && session.origin && session.origin !== expectedOrigin) {
      return null;
    }
  }
  return session;
}

export async function listFillSessions({ userId = '', chromeApi = getChromeApi() } = {}) {
  const all = await readAllSessions(chromeApi);
  return Object.values(all)
    .filter((s) => !userId || !s.userId || s.userId === String(userId))
    .sort((a, b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0));
}

export async function upsertFillSession(
  tabId,
  patch = {},
  { chromeApi = getChromeApi(), nowMs = Date.now(), broadcast = true } = {}
) {
  if (!Number.isInteger(tabId) || tabId <= 0) return null;
  const all = await readAllSessions(chromeApi);
  const key = String(tabId);
  const prev = all[key] || null;
  const nextUrl = patch.url !== undefined ? patch.url : prev?.url || '';
  const nextOrigin = patch.origin !== undefined
    ? patch.origin
    : deriveOriginFromUrl(nextUrl) || prev?.origin || null;

  const originChanged = Boolean(prev?.origin && nextOrigin && prev.origin !== nextOrigin);
  const base = originChanged || !prev
    ? {
        sessionId: generateSessionId(tabId),
        tabId,
        url: nextUrl,
        origin: nextOrigin,
        lifecycleState: FILL_LIFECYCLE_STATES.READY_TO_FILL,
        autoContinue: false,
        userId: patch.userId || '',
        allowAiAnswers: false,
        jobContext: null,
        resumeVersion: null,
        resumeFileName: '',
        currentStepKey: null,
        processedStepFingerprints: [],
        stepCount: 0,
        fieldsCount: 0,
        detection: null,
        fillResults: [],
        aiAnswers: [],
        lastSummary: null,
        repeatableSummary: null,
        docNotices: [],
        error: '',
        retryCount: 0,
        startedAt: new Date(nowMs).toISOString(),
      }
    : prev;

  const mergedFingerprints = Array.isArray(patch.processedStepFingerprints)
    ? Array.from(
        new Set([
          ...(Array.isArray(base.processedStepFingerprints) ? base.processedStepFingerprints : []),
          ...patch.processedStepFingerprints,
        ])
      ).slice(-30)
    : Array.isArray(base.processedStepFingerprints)
      ? base.processedStepFingerprints
      : [];

  const next = {
    ...base,
    ...patch,
    processedStepFingerprints: mergedFingerprints,
    stepCount:
      patch.stepCount !== undefined
        ? Math.max(Number(base.stepCount) || 0, Number(patch.stepCount) || 0, mergedFingerprints.length)
        : Math.max(Number(base.stepCount) || 0, mergedFingerprints.length),
    tabId,
    url: nextUrl,
    origin: nextOrigin,
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
  };

  all[key] = next;
  await writeAllSessions(all, chromeApi);
  if (broadcast) broadcastSessionUpdate(next, chromeApi);
  return next;
}

export async function removeFillSession(tabId, { chromeApi = getChromeApi() } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) return;
  stopRequestedTabs.add(tabId);
  activeLocks.delete(tabId);
  const all = await readAllSessions(chromeApi);
  if (Object.prototype.hasOwnProperty.call(all, String(tabId))) {
    delete all[String(tabId)];
    await writeAllSessions(all, chromeApi);
  }
}

/**
 * Recovers sessions left in transient active states after MV3 service worker
 * suspension/restart (when in-memory `activeLocks` is empty).
 */
export async function recoverInterruptedFillSessions({ chromeApi = getChromeApi() } = {}) {
  const all = await readAllSessions(chromeApi);
  const transientStates = new Set([
    FILL_LIFECYCLE_STATES.FILLING,
    FILL_LIFECYCLE_STATES.CONTINUING,
    FILL_LIFECYCLE_STATES.DETECTING_NEXT,
  ]);
  let recovered = 0;
  const nowMs = Date.now();
  for (const session of Object.values(all)) {
    if (transientStates.has(session.lifecycleState) && !activeLocks.has(session.tabId)) {
      session.lifecycleState = session.autoContinue
        ? FILL_LIFECYCLE_STATES.WAITING_TRANSITION
        : FILL_LIFECYCLE_STATES.PAUSED;
      session.updatedAtMs = nowMs;
      session.updatedAt = new Date(nowMs).toISOString();
      recovered += 1;
    }
  }
  if (recovered > 0) {
    await writeAllSessions(all, chromeApi);
  }
  return { recovered };
}

export async function requestStopFillSession(
  tabId,
  { userId = '', chromeApi = getChromeApi() } = {}
) {
  if (!Number.isInteger(tabId) || tabId <= 0) return null;
  const existing = await getFillSession(tabId, { userId, chromeApi });
  if (userId && !existing) return null;
  stopRequestedTabs.add(tabId);
  await stopAutofillOnTab(tabId).catch(() => {});
  if (!existing) return null;
  return upsertFillSession(
    tabId,
    {
      lifecycleState: FILL_LIFECYCLE_STATES.PAUSED,
      autoContinue: false,
    },
    { chromeApi }
  );
}

/**
 * Executes an independent, tab-isolated Fill Application cycle inside the MV3
 * service worker so switching tabs or closing the side panel never interrupts it.
 */
export async function runBackgroundFillCycle(
  {
    tabId,
    userId = '',
    url = '',
    jobContext = null,
    jobContextId = null,
    allowAiAnswers = false,
    isContinuation = false,
    profile: overrideProfile = null,
    resume: overrideResume = null,
    savedMemories: overrideMemories = null,
    aiAnswersOverride = null,
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return { ok: false, error: 'Invalid browser tab identifier.' };
  }

  if (activeLocks.has(tabId)) {
    return { ok: false, busy: true, error: 'Automation is already running on this tab.' };
  }

  activeLocks.add(tabId);
  stopRequestedTabs.delete(tabId);

  const scanFn = deps.prepareFormScanOnTab || prepareFormScanOnTab;
  const execFn = deps.executeAutofillOnTab || executeAutofillOnTab;
  const repFn = deps.executeRepeatableSectionsOnTab || executeRepeatableSectionsOnTab;
  const fetchProfileFn = deps.fetchProfile || fetchProfile;
  const fetchResumeFn = deps.fetchCurrentResume || fetchCurrentResume;
  const fetchMemFn = deps.fetchAnswerMemories || fetchAnswerMemories;
  const fetchLibFn = deps.loadPersonalLibrarySafe || loadPersonalLibrarySafe;
  const getLocalMemFn = deps.getLocalSavedAnswers || getLocalSavedAnswers;
  const genAiFn = deps.generateApplicationAnswers || generateApplicationAnswers;
  const uploadResumeFn = deps.runContextResumeUpload || runContextResumeUpload;

  try {
    const existing = await getFillSession(tabId, { chromeApi });
    const targetUrl = url || existing?.url || '';
    const effectiveUserId = userId || existing?.userId || '';
    const effectiveAllowAi =
      allowAiAnswers !== undefined ? Boolean(allowAiAnswers) : Boolean(existing?.allowAiAnswers);
    const effectiveJobContext = jobContext || existing?.jobContext || null;

    let session = await upsertFillSession(
      tabId,
      {
        userId: effectiveUserId,
        url: targetUrl,
        allowAiAnswers: effectiveAllowAi,
        jobContext: effectiveJobContext,
        lifecycleState: isContinuation
          ? FILL_LIFECYCLE_STATES.CONTINUING
          : FILL_LIFECYCLE_STATES.FILLING,
        autoContinue: true,
        error: '',
      },
      { chromeApi }
    );

    // 1. Scan strictly THIS tabId (never depends on currently focused tab).
    const scanRes = await scanFn(tabId);
    if (!scanRes?.ok || !scanRes.result?.ok) {
      session = await upsertFillSession(
        tabId,
        {
          lifecycleState: FILL_LIFECYCLE_STATES.FAILED,
          autoContinue: false,
          error: scanRes?.error || 'Could not scan this application tab.',
        },
        { chromeApi }
      );
      return { ok: false, session, error: session.error };
    }

    const currentDetection = scanRes.result;
    const stepKey = currentDetection?.stepInfo?.stepFingerprint || null;

    if (stopRequestedTabs.has(tabId)) {
      session = await upsertFillSession(
        tabId,
        {
          detection: currentDetection,
          fieldsCount: currentDetection?.fields?.length || 0,
          currentStepKey: stepKey,
          lifecycleState: FILL_LIFECYCLE_STATES.PAUSED,
          autoContinue: false,
        },
        { chromeApi }
      );
      return { ok: true, session, stoppedEarly: true };
    }

    // 2. Safety check: CAPTCHA always pauses cleanly for manual completion.
    if (currentDetection?.stepInfo?.captchaDetected) {
      session = await upsertFillSession(
        tabId,
        {
          detection: currentDetection,
          fieldsCount: currentDetection?.fields?.length || 0,
          currentStepKey: stepKey,
          lifecycleState: FILL_LIFECYCLE_STATES.WAITING_USER_INPUT,
          autoContinue: true,
          error: '',
        },
        { chromeApi }
      );
      return { ok: true, session, pausedForCaptcha: true };
    }

    if (!currentDetection?.fields?.length) {
      session = await upsertFillSession(
        tabId,
        {
          detection: currentDetection,
          fieldsCount: 0,
          currentStepKey: stepKey,
          lifecycleState: FILL_LIFECYCLE_STATES.WAITING_TRANSITION,
          autoContinue: Boolean(isContinuation),
        },
        { chromeApi }
      );
      return { ok: true, session, noFields: true };
    }

    // 3. Load latest verified profile, active resume (with resumeVersion), and Answer Memory.
    let profile = overrideProfile;
    let resume = overrideResume;
    let memories = overrideMemories;
    let personalLibrary = null;

    const loads = [];
    loads.push(
      Promise.resolve()
        .then(() => fetchLibFn({ userId: effectiveUserId }))
        .then((snap) => { personalLibrary = snap || null; })
        .catch(() => { personalLibrary = null; })
    );
    if (!profile) {
      loads.push(
        fetchProfileFn().then((r) => {
          if (r?.ok) profile = r.data?.profile || null;
        })
      );
    }
    if (!resume) {
      loads.push(
        fetchResumeFn().then((r) => {
          if (r?.ok) resume = r.data?.resume || null;
        })
      );
    }
    if (!memories) {
      loads.push(
        Promise.all([
          effectiveUserId ? getLocalMemFn(effectiveUserId, { chromeApi }) : Promise.resolve([]),
          fetchMemFn(100),
        ]).then(([localList, remoteRes]) => {
          const remoteList = remoteRes?.ok && Array.isArray(remoteRes.data?.items)
            ? remoteRes.data.items
            : [];
          memories = [...remoteList, ...localList];
        })
      );
    }
    await Promise.all(loads);

    const hasResume = Boolean(resume);
    const resumeVersion = resume?.resumeVersion || resume?.updatedAt || null;
    const hasMultiEntries = Boolean(
      (profile?.education?.length || 0) > 0 ||
      (profile?.experience?.length || 0) + (profile?.internships?.length || 0) > 0 ||
      (profile?.projects?.length || 0) > 0 ||
      (profile?.certifications?.length || 0) > 0 ||
      (profile?.languages?.length || 0) > 0
    );

    let effectivePlan = buildAutofillPlan({
      fields: currentDetection.fields || [],
      profile,
      answerMemories: memories || [],
      personalLibrary,
      jobContext: effectiveJobContext || {},
      hasUploadedResume: hasResume,
      deferRepeatableSections: hasMultiEntries,
    });

    // 4. Draft grounded AI answers for eligible open-ended questions when enabled.
    let latestAiAnswers = Array.isArray(aiAnswersOverride) ? aiAnswersOverride : [];
    const eligibleAi = selectEligibleAiQuestions(effectivePlan);
    if (effectiveAllowAi && eligibleAi.length > 0 && latestAiAnswers.length === 0) {
      try {
        const aiRes = await genAiFn({
          questions: eligibleAi,
          jobContext: {
            jobTitle: effectiveJobContext?.jobTitle || currentDetection?.jobTitle || '',
            companyName: effectiveJobContext?.companyName || currentDetection?.companyName || '',
            location: effectiveJobContext?.location || '',
            jobDescription: effectiveJobContext?.jobDescription || '',
          },
        });
        if (aiRes?.ok && Array.isArray(aiRes.data?.answers)) {
          latestAiAnswers = aiRes.data.answers;
        }
      } catch {
        // Non-fatal: still fill deterministic profile/memory fields cleanly.
      }
    }
    if (latestAiAnswers.length > 0) {
      effectivePlan = mergeAiAnswersIntoPlan(effectivePlan, latestAiAnswers);
    }

    // 5. Execute autofill strictly on THIS tabId.
    const payload = buildDirectAutofillPayload(effectivePlan, {
      allowAiAnswers: effectiveAllowAi,
    });

    session = await upsertFillSession(
      tabId,
      {
        detection: currentDetection,
        fieldsCount: currentDetection.fields.length,
        currentStepKey: stepKey,
        resumeVersion,
        resumeFileName: resume?.originalFileName || '',
        aiAnswers: latestAiAnswers,
        lifecycleState: FILL_LIFECYCLE_STATES.FILLING,
      },
      { chromeApi }
    );

    const execRes = await execFn(tabId, payload, {
      monitorContext: {
        profile,
        answerMemories: memories || [],
        personalLibrary: personalLibrary || null,
        jobContext: {
          jobTitle: effectiveJobContext?.jobTitle || currentDetection?.jobTitle || '',
          companyName: effectiveJobContext?.companyName || currentDetection?.companyName || '',
          jobDescription: effectiveJobContext?.jobDescription || '',
        },
        hasUploadedResume: hasResume,
      },
    });
    if (!execRes?.ok) {
      session = await upsertFillSession(
        tabId,
        {
          lifecycleState: FILL_LIFECYCLE_STATES.FAILED,
          autoContinue: false,
          error: execRes?.error || 'Autofill execution failed.',
          retryCount: (Number(session.retryCount) || 0) + 1,
        },
        { chromeApi }
      );
      return { ok: false, session, error: session.error };
    }

    const results = Array.isArray(execRes.results) ? execRes.results : [];
    let summary = execRes.summary ? { ...execRes.summary } : null;
    const docNotices = [];

    // 6. Optional verified resume upload (strictly bound to this job context or original resume).
    const docFields = findDocumentFields(currentDetection.fields || []);
    if (!summary?.stoppedEarly && !stopRequestedTabs.has(tabId) && docFields.resumeUploadFields.length > 0 && hasResume) {
      const resolvedContextId =
        jobContextId ||
        createJobContextId({
          url: targetUrl || currentDetection?.stepInfo?.sanitizedUrl || '',
          jobTitle: effectiveJobContext?.jobTitle || currentDetection?.jobTitle || '',
          companyName: effectiveJobContext?.companyName || currentDetection?.companyName || '',
          tabId,
        });
      const uploadOutcome = await uploadResumeFn({
        userId: effectiveUserId,
        jobContextId: resolvedContextId,
        originalResume: resume,
        targetTabId: tabId,
        resumeUploadFields: docFields.resumeUploadFields,
        downloadOriginal: downloadResumeFile,
        downloadJobSpecific: downloadOptimizedResumePdf,
        uploadFile: uploadFileOnTab,
      }).catch(() => null);
      if (uploadOutcome?.attempted) {
        if (uploadOutcome.verified) {
          docNotices.push(`Resume attached (${uploadOutcome.fileName}).`);
        } else if (uploadOutcome.manualFallback) {
          docNotices.push(`Resume needs manual upload (${uploadOutcome.fileName}).`);
        }
      }
    }

    // 7. Dynamic repeatable sections (Education, Experience, Projects, Certifications).
    let repResult = null;
    if (!summary?.stoppedEarly && !stopRequestedTabs.has(tabId) && hasMultiEntries) {
      const repRes = await repFn(tabId, profile).catch(() => null);
      if (repRes?.ok && repRes.sections?.length > 0) {
        repResult = repRes;
        summary = {
          ...summary,
          stoppedEarly: Boolean(summary?.stoppedEarly || repRes.summary?.stoppedEarly),
          repeatableEntriesAdded: Number(repRes.summary?.entriesAdded || 0),
          repeatableEntriesFilled: Number(repRes.summary?.entriesFilled || 0),
          repeatableEntriesFailed: Number(repRes.summary?.entriesFailed || 0),
        };
      }
    }

    // 8. Compute honest next lifecycle state & record processed step fingerprint.
    const processed = Array.from(
      new Set([...(session.processedStepFingerprints || []), ...(stepKey ? [stepKey] : [])])
    ).slice(-30);
    const stepCount = processed.length;

    const stoppedEarly = Boolean(summary?.stoppedEarly || stopRequestedTabs.has(tabId));
    const hasFinalSubmit =
      Boolean(currentDetection?.stepInfo?.hasSubmitControl) &&
      !currentDetection?.stepInfo?.hasNextControl;
    const hasAttentionItems = results.some(
      (r) =>
        r?.outcome === 'failed_verification' ||
        r?.outcome === 'manual_action_required'
    );

    let nextState = FILL_LIFECYCLE_STATES.WAITING_TRANSITION;
    let nextAutoContinue = true;

    if (stoppedEarly) {
      nextState = FILL_LIFECYCLE_STATES.PAUSED;
      nextAutoContinue = false;
    } else if (hasFinalSubmit) {
      // NEVER click Submit/Apply automatically — leave cleanly ready for user review!
      nextState = hasAttentionItems
        ? FILL_LIFECYCLE_STATES.WAITING_USER_INPUT
        : FILL_LIFECYCLE_STATES.COMPLETED;
      nextAutoContinue = false;
    } else if (hasAttentionItems) {
      // Keep autoContinue=true so after user completes manual items & clicks Next, we continue automatically!
      nextState = FILL_LIFECYCLE_STATES.WAITING_USER_INPUT;
      nextAutoContinue = true;
    } else if (stepCount >= MAX_AUTO_STEPS) {
      nextState = FILL_LIFECYCLE_STATES.WAITING_USER_INPUT;
      nextAutoContinue = false;
    }

    session = await upsertFillSession(
      tabId,
      {
        detection: currentDetection,
        fieldsCount: currentDetection.fields.length,
        currentStepKey: stepKey,
        processedStepFingerprints: processed,
        stepCount,
        fillResults: results,
        aiAnswers: latestAiAnswers,
        lastSummary: summary,
        repeatableSummary: repResult,
        docNotices,
        lifecycleState: nextState,
        autoContinue: nextAutoContinue,
        error: '',
      },
      { chromeApi }
    );

    return { ok: true, session, results, summary, repeatableSummary: repResult };
  } catch (err) {
    const errorMsg = String(err?.message || 'Unexpected error during autofill.');
    const session = await upsertFillSession(
      tabId,
      {
        lifecycleState: FILL_LIFECYCLE_STATES.FAILED,
        autoContinue: false,
        error: errorMsg,
      },
      { chromeApi }
    );
    return { ok: false, session, error: errorMsg };
  } finally {
    activeLocks.delete(tabId);
    stopRequestedTabs.delete(tabId);
  }
}

/**
 * Automatically continues Fill Application on a tab when its page transitions to a
 * new application step/section, without requiring another click on "Fill Application".
 * Never clicks Next/Submit, never loops on the same fingerprint, never crosses origins.
 */
export async function handleTabStepTransition(
  { tabId, url = '', detection = null },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  if (!Number.isInteger(tabId) || tabId <= 0 || activeLocks.has(tabId)) {
    return { continued: false, reason: 'locked_or_invalid' };
  }

  const session = await getFillSession(tabId, { expectedUrl: url, chromeApi });
  if (!session || !session.autoContinue) {
    return { continued: false, reason: 'no_active_session' };
  }

  const continuableStates = new Set([
    FILL_LIFECYCLE_STATES.WAITING_TRANSITION,
    FILL_LIFECYCLE_STATES.WAITING_USER_INPUT,
  ]);
  if (!continuableStates.has(session.lifecycleState)) {
    return { continued: false, reason: 'state_not_continuable' };
  }

  const nextFingerprint = detection?.stepInfo?.stepFingerprint || '';
  if (!nextFingerprint) {
    return { continued: false, reason: 'missing_fingerprint' };
  }
  if ((session.processedStepFingerprints || []).includes(nextFingerprint)) {
    return { continued: false, reason: 'already_processed_step' };
  }
  if ((session.stepCount || 0) >= MAX_AUTO_STEPS) {
    return { continued: false, reason: 'max_steps_reached' };
  }
  if (detection?.stepInfo?.captchaDetected) {
    await upsertFillSession(
      tabId,
      {
        detection,
        currentStepKey: nextFingerprint,
        lifecycleState: FILL_LIFECYCLE_STATES.WAITING_USER_INPUT,
      },
      { chromeApi }
    );
    return { continued: false, reason: 'captcha_detected' };
  }
  if (!detection?.fields?.length) {
    return { continued: false, reason: 'no_fields_yet' };
  }

  await upsertFillSession(
    tabId,
    {
      lifecycleState: FILL_LIFECYCLE_STATES.DETECTING_NEXT,
      currentStepKey: nextFingerprint,
      detection,
      url: url || session.url,
    },
    { chromeApi }
  );

  const waitFn = deps.waitFn || ((ms) => new Promise((r) => setTimeout(r, ms)));
  await waitFn(TRANSITION_STABILITY_DELAY_MS);

  // Re-check lock & session after brief DOM stability wait.
  const latest = await getFillSession(tabId, { expectedUrl: url, chromeApi });
  if (!latest || !latest.autoContinue || activeLocks.has(tabId)) {
    return { continued: false, reason: 'cancelled_during_wait' };
  }

  const res = await runBackgroundFillCycle(
    {
      tabId,
      userId: latest.userId,
      url: url || latest.url,
      jobContext: latest.jobContext,
      allowAiAnswers: latest.allowAiAnswers,
      isContinuation: true,
    },
    deps
  );
  return { continued: Boolean(res?.ok), result: res };
}
