import {
  MULTIPAGE_SESSION_STATUS,
  STEP_STATUS,
} from '../../../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../autofill/autofillConstants.js';
import { sanitizeStepUrl } from './stepDetector.js';

export function deriveOriginFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function isSameOriginUrl(targetUrl, expectedOrigin) {
  if (!targetUrl || !expectedOrigin) return false;
  return deriveOriginFromUrl(targetUrl) === expectedOrigin;
}

function emptySummary() {
  return {
    filled: 0,
    alreadyPopulated: 0,
    skipped: 0,
    manualActionRequired: 0,
    failedVerification: 0,
  };
}

function summarizeFilledFields(filledFields = {}) {
  const summary = emptySummary();
  for (const record of Object.values(filledFields)) {
    if (record.outcome === FILL_OUTCOME.FILLED && record.verified) {
      summary.filled += 1;
    } else if (record.outcome === FILL_OUTCOME.ALREADY_POPULATED && record.verified) {
      summary.alreadyPopulated += 1;
    } else if (record.outcome === FILL_OUTCOME.MANUAL_ACTION_REQUIRED) {
      summary.manualActionRequired += 1;
    } else if (record.outcome === FILL_OUTCOME.FAILED_VERIFICATION) {
      summary.failedVerification += 1;
    } else {
      summary.skipped += 1;
    }
  }
  return summary;
}

/**
 * Computes step status honestly:
 * A step is marked COMPLETED ONLY when:
 * - at least one field is genuinely verified (filled or already_populated with verified=true),
 * - zero fields failed verification,
 * - zero fields require manual action, and
 * - every detected required field on the step is verified.
 */
export function computeStepStatus(stepRecord) {
  if (!stepRecord) return STEP_STATUS.PENDING;

  const fieldEntries = Object.values(stepRecord.filledFields || {});
  if (fieldEntries.length === 0) {
    return STEP_STATUS.PENDING;
  }

  let verifiedCount = 0;
  let manualCount = 0;
  let failedCount = 0;

  for (const entry of fieldEntries) {
    if (entry.outcome === FILL_OUTCOME.FAILED_VERIFICATION) {
      failedCount += 1;
    } else if (entry.outcome === FILL_OUTCOME.MANUAL_ACTION_REQUIRED) {
      manualCount += 1;
    } else if (
      entry.verified === true &&
      (entry.outcome === FILL_OUTCOME.FILLED || entry.outcome === FILL_OUTCOME.ALREADY_POPULATED)
    ) {
      verifiedCount += 1;
    }
  }

  if (failedCount > 0) {
    return STEP_STATUS.PARTIAL;
  }
  if (manualCount > 0) {
    return STEP_STATUS.NEEDS_MANUAL;
  }

  const requiredIds = Array.isArray(stepRecord.requiredFieldIds) ? stepRecord.requiredFieldIds : [];
  const allRequiredVerified = requiredIds.every((id) => {
    const rec = stepRecord.filledFields?.[id];
    return Boolean(
      rec &&
        rec.verified === true &&
        (rec.outcome === FILL_OUTCOME.FILLED || rec.outcome === FILL_OUTCOME.ALREADY_POPULATED)
    );
  });

  if (verifiedCount > 0 && allRequiredVerified) {
    return STEP_STATUS.COMPLETED;
  }
  if (verifiedCount > 0) {
    return STEP_STATUS.PARTIAL;
  }
  return STEP_STATUS.PENDING;
}

export function createMultiPageSession({
  tabId,
  url,
  domain = null,
  companyName = null,
  jobTitle = null,
  now = new Date().toISOString(),
} = {}) {
  const origin = deriveOriginFromUrl(url);
  return {
    sessionId: `mp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    tabId: Number.isInteger(tabId) ? tabId : null,
    origin,
    domain,
    companyName: companyName || null,
    jobTitle: jobTitle || null,
    status: MULTIPAGE_SESSION_STATUS.IN_PROGRESS,
    createdAt: now,
    updatedAt: now,
    currentStepKey: null,
    currentUrl: sanitizeStepUrl(url),
    totalSteps: null,
    lastKnownStepNumber: null,
    captchaDetected: false,
    steps: {},
  };
}

/**
 * Registers or refreshes the currently detected step inside an existing session
 * without erasing any previously recorded verified fields from this or other steps.
 */
export function recordStepScan(session, scanResult, { now = new Date().toISOString() } = {}) {
  if (!session || !scanResult?.ok) return session;

  const stepInfo = scanResult.stepInfo || {};
  const stepKey = stepInfo.stepFingerprint || `s?:${Object.keys(session.steps || {}).length + 1}`;
  const fields = Array.isArray(scanResult.fields) ? scanResult.fields : [];
  const existing = session.steps?.[stepKey];

  const fieldIds = fields.map((f) => f.id).filter(Boolean);
  const requiredFieldIds = fields.filter((f) => f.required).map((f) => f.id).filter(Boolean);
  const visitOrder = existing?.visitOrder ?? Object.keys(session.steps || {}).length + 1;

  const nextStep = {
    stepKey,
    stepNumber: Number.isInteger(stepInfo.currentStep)
      ? stepInfo.currentStep
      : existing?.stepNumber ?? null,
    visitOrder,
    label: stepInfo.stepLabel || existing?.label || null,
    url: stepInfo.sanitizedUrl || existing?.url || null,
    fieldIds,
    requiredFieldIds,
    filledFields: existing?.filledFields ? { ...existing.filledFields } : {},
    summary: existing?.summary ? { ...existing.summary } : emptySummary(),
    hasNextControl: Boolean(stepInfo.hasNextControl),
    hasPreviousControl: Boolean(stepInfo.hasPreviousControl),
    hasSubmitControl: Boolean(stepInfo.hasSubmitControl),
    nextControlLabel: stepInfo.nextControlLabel || null,
    previousControlLabel: stepInfo.previousControlLabel || null,
    submitControlLabel: stepInfo.submitControlLabel || null,
    captchaDetected: Boolean(stepInfo.captchaDetected),
    lastScannedAt: now,
    lastFilledAt: existing?.lastFilledAt || null,
    status: existing?.status || STEP_STATUS.PENDING,
  };

  nextStep.summary = summarizeFilledFields(nextStep.filledFields);
  nextStep.status = computeStepStatus(nextStep);

  const detectedTotal = Number.isInteger(stepInfo.totalSteps) ? stepInfo.totalSteps : null;
  const totalSteps = detectedTotal ?? session.totalSteps ?? null;

  let nextSessionStatus = session.status;
  if (
    nextSessionStatus !== MULTIPAGE_SESSION_STATUS.PAUSED &&
    nextSessionStatus !== MULTIPAGE_SESSION_STATUS.STOPPED
  ) {
    nextSessionStatus =
      nextStep.hasSubmitControl && !nextStep.hasNextControl
        ? MULTIPAGE_SESSION_STATUS.READY_TO_SUBMIT
        : MULTIPAGE_SESSION_STATUS.IN_PROGRESS;
  }

  return {
    ...session,
    domain: scanResult.domain || session.domain || null,
    companyName: scanResult.companyName || session.companyName || null,
    jobTitle: scanResult.jobTitle || session.jobTitle || null,
    status: nextSessionStatus,
    updatedAt: now,
    currentStepKey: stepKey,
    currentUrl: nextStep.url || session.currentUrl,
    totalSteps,
    lastKnownStepNumber: nextStep.stepNumber ?? session.lastKnownStepNumber,
    captchaDetected: nextStep.captchaDetected,
    steps: {
      ...session.steps,
      [stepKey]: nextStep,
    },
  };
}

/**
 * Records verified fill outcomes for a step WITHOUT storing raw user field values
 * and WITHOUT overwriting an already-verified record with a skipped/stopped entry.
 */
export function recordStepFillOutcome(
  session,
  stepKey,
  results = [],
  { stoppedEarly = false, allowVerifiedDowngrade = false, now = new Date().toISOString() } = {}
) {
  if (!session || !stepKey || !session.steps?.[stepKey]) {
    return session;
  }

  const currentStep = session.steps[stepKey];
  const nextFilledFields = { ...(currentStep.filledFields || {}) };

  for (const item of results) {
    if (!item?.fieldId) continue;

    const prev = nextFilledFields[item.fieldId];
    const isVerified =
      item.verified === true &&
      (item.outcome === FILL_OUTCOME.FILLED || item.outcome === FILL_OUTCOME.ALREADY_POPULATED);

    const isDeliberateCorrection = Boolean(
      allowVerifiedDowngrade || item.userApprovedOverwrite
    );

    // Never downgrade a previously verified field to skipped/failed/manual on an ordinary
    // rerun (stopped or completed). Only a new verified fill or explicit user correction replaces it.
    if (
      prev?.verified === true &&
      !isVerified &&
      !isDeliberateCorrection &&
      (item.outcome === FILL_OUTCOME.SKIPPED ||
        item.outcome === FILL_OUTCOME.FAILED_VERIFICATION ||
        item.outcome === FILL_OUTCOME.MANUAL_ACTION_REQUIRED)
    ) {
      continue;
    }

    nextFilledFields[item.fieldId] = {
      fieldId: item.fieldId,
      label: item.label || prev?.label || item.fieldId,
      matchSource: item.matchSource || prev?.matchSource || null,
      outcome: item.outcome,
      verified: isVerified,
      reason: item.reason || '',
      updatedAt: now,
    };
  }

  const nextStep = {
    ...currentStep,
    filledFields: nextFilledFields,
    summary: summarizeFilledFields(nextFilledFields),
    lastFilledAt: now,
  };
  nextStep.status = computeStepStatus(nextStep);

  let nextSessionStatus = session.status;
  if (stoppedEarly) {
    nextSessionStatus = MULTIPAGE_SESSION_STATUS.PAUSED;
  } else if (nextStep.hasSubmitControl && !nextStep.hasNextControl) {
    nextSessionStatus = MULTIPAGE_SESSION_STATUS.READY_TO_SUBMIT;
  } else {
    nextSessionStatus = MULTIPAGE_SESSION_STATUS.IN_PROGRESS;
  }

  return {
    ...session,
    status: nextSessionStatus,
    updatedAt: now,
    steps: {
      ...session.steps,
      [stepKey]: nextStep,
    },
  };
}

export function setSessionStatus(session, status, { now = new Date().toISOString() } = {}) {
  if (!session) return session;
  return {
    ...session,
    status,
    updatedAt: now,
  };
}

/**
 * Prevents duplicate filling on Resume or when revisiting a step:
 * Any field already verified in `stepRecord.filledFields` is flipped to
 * ALREADY_POPULATED with approved=false so it won't be silently re-filled.
 */
export function applySessionProgressToPlan(plan = [], stepRecord = null) {
  if (!stepRecord?.filledFields) {
    return plan;
  }

  return plan.map((item) => {
    const prev = stepRecord.filledFields[item.fieldId];
    if (
      !prev ||
      prev.verified !== true ||
      (prev.outcome !== FILL_OUTCOME.FILLED && prev.outcome !== FILL_OUTCOME.ALREADY_POPULATED)
    ) {
      return item;
    }

    // Keep manual-only / legal / resume fields marked manual.
    if (item.status === MATCH_STATUS.MANUAL_ACTION_REQUIRED) {
      return item;
    }

    return {
      ...item,
      status: MATCH_STATUS.ALREADY_POPULATED,
      approved: false,
      allowOverwrite: false,
      alreadyCompletedInSession: true,
      reason: 'Already filled and verified earlier in this session.',
    };
  });
}

export function getSessionProgressSummary(session) {
  if (!session) {
    return {
      visitedSteps: 0,
      completedSteps: 0,
      manualSteps: 0,
      partialSteps: 0,
      currentStepNumber: null,
      totalSteps: null,
      currentStepRecord: null,
      orderedSteps: [],
      percentComplete: null,
    };
  }

  const orderedSteps = Object.values(session.steps || {}).sort((a, b) => {
    if (a.stepNumber !== null && b.stepNumber !== null && a.stepNumber !== b.stepNumber) {
      return a.stepNumber - b.stepNumber;
    }
    return a.visitOrder - b.visitOrder;
  });

  let completedSteps = 0;
  let manualSteps = 0;
  let partialSteps = 0;

  for (const step of orderedSteps) {
    if (step.status === STEP_STATUS.COMPLETED) completedSteps += 1;
    else if (step.status === STEP_STATUS.NEEDS_MANUAL) manualSteps += 1;
    else if (step.status === STEP_STATUS.PARTIAL) partialSteps += 1;
  }

  const currentStepRecord = session.currentStepKey
    ? session.steps?.[session.currentStepKey] || null
    : null;
  const totalSteps = session.totalSteps || null;
  const percentComplete =
    totalSteps && totalSteps >= 2
      ? Math.min(100, Math.round((completedSteps / totalSteps) * 100))
      : null;

  return {
    visitedSteps: orderedSteps.length,
    completedSteps,
    manualSteps,
    partialSteps,
    currentStepNumber: currentStepRecord?.stepNumber ?? null,
    totalSteps,
    currentStepRecord,
    orderedSteps,
    percentComplete,
  };
}

/**
 * Resolves the best safe "Take me there" destination for the user.
 * Never clicks controls or navigates cross-origin.
 */
export function findNextAttentionTarget(session, targetStepKey = null) {
  if (!session) return null;

  const currentStep = session.currentStepKey ? session.steps?.[session.currentStepKey] : null;
  const step = targetStepKey ? session.steps?.[targetStepKey] : currentStep;
  if (!step) return null;

  // If targeting a different step on the same origin, return a safe URL navigation hint.
  if (targetStepKey && targetStepKey !== session.currentStepKey) {
    if (step.url && isSameOriginUrl(step.url, session.origin)) {
      return {
        kind: 'navigate_url',
        url: step.url,
        stepKey: step.stepKey,
        label: step.label || `Step ${step.stepNumber || step.visitOrder}`,
      };
    }
    return {
      kind: 'step_unavailable',
      stepKey: step.stepKey,
      label: step.label || `Step ${step.stepNumber || step.visitOrder}`,
    };
  }

  const fieldRecords = Object.values(step.filledFields || {});
  const failed = fieldRecords.find((r) => r.outcome === FILL_OUTCOME.FAILED_VERIFICATION);
  if (failed) {
    return { kind: 'field', fieldId: failed.fieldId, label: failed.label, reason: 'failed_verification' };
  }

  const manual = fieldRecords.find((r) => r.outcome === FILL_OUTCOME.MANUAL_ACTION_REQUIRED);
  if (manual) {
    return { kind: 'field', fieldId: manual.fieldId, label: manual.label, reason: 'manual_action_required' };
  }

  if (step.status === STEP_STATUS.COMPLETED && step.hasNextControl) {
    return {
      kind: 'control',
      controlType: 'next',
      label: step.nextControlLabel || 'Next',
    };
  }

  if (step.status === STEP_STATUS.COMPLETED && step.hasSubmitControl && !step.hasNextControl) {
    return {
      kind: 'control',
      controlType: 'submit',
      label: step.submitControlLabel || 'Submit',
    };
  }

  if (step.hasNextControl) {
    return {
      kind: 'control',
      controlType: 'next',
      label: step.nextControlLabel || 'Next',
    };
  }

  if (step.hasSubmitControl) {
    return {
      kind: 'control',
      controlType: 'submit',
      label: step.submitControlLabel || 'Submit',
    };
  }

  return null;
}
