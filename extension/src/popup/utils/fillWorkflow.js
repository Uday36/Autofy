import { ANSWER_STATUS, AUTOFILL_MODES } from '../../../../shared/constants.js';
import {
  CONFIDENCE_THRESHOLDS,
  FILL_OUTCOME,
  LEGAL_CHECKBOX_PATTERNS,
  MATCH_STATUS,
} from '../../content/autofill/autofillConstants.js';

/**
 * Priority 3 enables grounded AI Application Question Answering strictly behind
 * explicit separate user opt-in (`aiAnswersOptIn: true` + `auto_with_ai_answers`).
 */
export const AI_ANSWERS_AVAILABLE = true;
export const AI_DIRECT_AUTOFILL_THRESHOLD = CONFIDENCE_THRESHOLDS.HIGH;

export const PERMISSION_MODE_OPTIONS = Object.freeze([
  {
    id: AUTOFILL_MODES.ASK_FIRST,
    shortLabel: 'Ask',
    label: 'Ask before filling',
    description: 'Scan automatically and review every value before filling.',
    disabled: false,
  },
  {
    id: AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE,
    shortLabel: 'Auto',
    label: 'Auto-fill high confidence',
    description: 'One-click autofill for high-confidence profile fields. AI answers stay off.',
    disabled: false,
  },
  {
    id: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
    shortLabel: 'Auto + AI',
    label: 'Auto + AI answers',
    description: 'Standard autofill plus grounded AI answers (requires separate opt-in; >= 85% confidence).',
    disabled: !AI_ANSWERS_AVAILABLE,
    requiresAiOptIn: true,
    badge: 'Opt-in',
  },
]);

/**
 * Resolves the effective autofill mode enforced by both user consent,
 * separate AI opt-in, and Priority 3 availability.
 */
export function getEffectiveAutofillMode(preferences = {}) {
  const rawMode = preferences?.autofillMode;
  const aiAllowed = AI_ANSWERS_AVAILABLE && Boolean(preferences?.aiAnswersOptIn);

  if (rawMode === AUTOFILL_MODES.ASK_FIRST) {
    return AUTOFILL_MODES.ASK_FIRST;
  }

  if (rawMode === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS && aiAllowed) {
    return AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS;
  }

  return AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE;
}

/**
 * Returns true ONLY when the user has explicitly granted first-run consent
 * AND the effective mode permits automatic high-confidence filling.
 */
export function canRunDirectAutofill(preferences = {}) {
  if (!preferences?.autofillConsentGranted) {
    return false;
  }
  const mode = getEffectiveAutofillMode(preferences);
  return (
    mode === AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE ||
    mode === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS
  );
}

/**
 * Returns true ONLY when consent is granted, separate AI opt-in is true,
 * and mode is explicitly `auto_with_ai_answers`.
 */
export function canAutoFillAiAnswers(preferences = {}) {
  return (
    AI_ANSWERS_AVAILABLE &&
    Boolean(preferences?.autofillConsentGranted) &&
    Boolean(preferences?.aiAnswersOptIn) &&
    getEffectiveAutofillMode(preferences) === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS
  );
}

const AI_ELIGIBLE_FIELD_TYPES = new Set([
  'text',
  'textarea',
  'select',
  'custom-select',
  'radio-group',
  'checkbox-group',
]);

const AI_EXCLUDED_SOURCES = new Set([
  'resume_upload',
  'resume_autofill_helper',
  'other_file_upload',
  'legal_declaration',
  'manual_only_question',
  'unstable_locator',
  'custom_combobox',
]);

function isAiCandidateItem(item) {
  if (!item || item.alreadyCompletedInSession) return false;
  if (!AI_ELIGIBLE_FIELD_TYPES.has(item.type)) return false;
  if (AI_EXCLUDED_SOURCES.has(item.matchSource)) return false;
  if (item.status === MATCH_STATUS.ALREADY_POPULATED || item.status === MATCH_STATUS.CONFLICT_EXISTING) {
    return false;
  }
  if (item.matchSource === 'open_ended_question') return true;
  // Unmatched/skipped, medium-confidence review, and empty profile fields can be understood by AI
  // using verified resume/profile/Answer Memory (AI returns needs_input if evidence is absent).
  if (item.status === MATCH_STATUS.SKIPPED || item.status === MATCH_STATUS.NEEDS_REVIEW) return true;
  if (item.status === MATCH_STATUS.MANUAL_ACTION_REQUIRED && item.matchSource !== 'manual_only_question') {
    return true;
  }
  return false;
}

/**
 * Selects non-sensitive open-ended, unmatched, and option-based application questions
 * eligible for grounded AI answering (never sends sensitive, legal, or file fields).
 */
export function selectEligibleAiQuestions(plan = []) {
  return (Array.isArray(plan) ? plan : [])
    .filter((item) => isAiCandidateItem(item))
    .slice(0, 25)
    .map((item) => ({
      fieldId: item.fieldId,
      label: item.label,
      fieldType: AI_ELIGIBLE_FIELD_TYPES.has(item.type) ? item.type : 'textarea',
      ...(Array.isArray(item.options) && item.options.length > 0
        ? { options: item.options.map((o) => String(o?.label || o?.value || '').trim()).filter(Boolean).slice(0, 60) }
        : {}),
    }));
}

/**
 * Attaches backend AI answer results onto eligible plan items without ever
 * mutating standard profile matches, already-populated fields, or sensitive blocks.
 */
export function mergeAiAnswersIntoPlan(plan = [], aiAnswers = []) {
  const byId = new Map();
  for (const ans of Array.isArray(aiAnswers) ? aiAnswers : []) {
    if (ans?.fieldId) {
      byId.set(ans.fieldId, ans);
    }
  }

  return (Array.isArray(plan) ? plan : []).map((item) => {
    const ans = byId.get(item.fieldId);
    if (!ans || !isAiCandidateItem(item)) {
      return item;
    }

    if (ans.status === ANSWER_STATUS.SENSITIVE) {
      return {
        ...item,
        matchSource: 'manual_only_question',
        aiStatus: ANSWER_STATUS.SENSITIVE,
        aiAnswer: '',
        aiConfidence: 0,
        aiEvidenceSources: [],
        aiMissingInfo: ans.missingInformation || ['Sensitive or personal question — answer manually.'],
        aiWarnings: [],
        reason: 'Sensitive or personal question — answer manually.',
      };
    }

    return {
      ...item,
      aiStatus: ans.status,
      aiAnswer: typeof ans.answer === 'string' ? ans.answer : '',
      aiConfidence: Number(ans.confidence || 0),
      aiEvidenceSources: Array.isArray(ans.evidenceSources) ? ans.evidenceSources : [],
      aiMissingInfo: Array.isArray(ans.missingInformation) ? ans.missingInformation : [],
      aiWarnings: Array.isArray(ans.warnings) ? ans.warnings : [],
      aiUsedMemoryId: ans.usedMemoryId || null,
      aiMemoryReevaluated: Boolean(ans.memoryReevaluated),
    };
  });
}

function isAiItemEligibleForDirectFill(item) {
  return Boolean(
    item &&
      isAiCandidateItem(item) &&
      !item.alreadyCompletedInSession &&
      item.aiStatus === ANSWER_STATUS.READY &&
      item.aiConfidence >= AI_DIRECT_AUTOFILL_THRESHOLD &&
      typeof item.aiAnswer === 'string' &&
      item.aiAnswer.trim().length > 0 &&
      (!Array.isArray(item.aiWarnings) || item.aiWarnings.length === 0)
  );
}

/**
 * Selects only high-confidence, empty, non-sensitive, unverified-in-session fields
 * for direct one-click autofill. Includes grounded AI answers ONLY when allowAiAnswers=true
 * and confidence >= 0.85 with zero grounding warnings.
 */
export function selectAutoFillItems(plan = [], { allowAiAnswers = false } = {}) {
  return (Array.isArray(plan) ? plan : []).filter((item) => {
    if (!item || item.alreadyCompletedInSession) return false;
    if (
      item.status === MATCH_STATUS.READY &&
      item.confidence >= CONFIDENCE_THRESHOLDS.HIGH &&
      typeof item.proposedValue === 'string' &&
      item.proposedValue.trim().length > 0
    ) {
      return true;
    }
    if (allowAiAnswers && isAiItemEligibleForDirectFill(item)) {
      return true;
    }
    return false;
  });
}

/**
 * Builds execution payload for direct autofill mode: high-confidence READY items
 * (and eligible grounded AI answers when allowAiAnswers=true) are approved automatically.
 */
export function buildDirectAutofillPayload(plan = [], { allowAiAnswers = false } = {}) {
  const autoItems = selectAutoFillItems(plan, { allowAiAnswers });
  const autoSet = new Set(autoItems.map((item) => item.fieldId));

  return (Array.isArray(plan) ? plan : []).map((item) => {
    const isAiFill = allowAiAnswers && isAiItemEligibleForDirectFill(item);
    return {
      fieldId: item.fieldId,
      label: item.label,
      expectedType: item.expectedType || item.type || '',
      expectedName: item.expectedName || '',
      expectedLabel: item.expectedLabel || item.label || '',
      ...(item.sectionHeading ? { sectionHeading: item.sectionHeading } : {}),
      matchSource: item.matchSource || null,
      approved: autoSet.has(item.fieldId),
      value: isAiFill ? item.aiAnswer : item.proposedValue || '',
      allowOverwrite: false,
      reason: isAiFill
        ? `Grounded AI answer (${Math.round(item.aiConfidence * 100)}% confidence).`
        : item.reason || '',
    };
  });
}

function classifyAttentionBadge(item, outcomeEntry) {
  if (outcomeEntry?.outcome === FILL_OUTCOME.FAILED_VERIFICATION) {
    return { label: 'Failed', tone: 'rose', kind: 'failed' };
  }
  if (item.matchSource === 'resume_autofill_helper') {
    return { label: 'Shortcut', tone: 'slate', kind: 'resume_helper' };
  }
  if (item.matchSource === 'other_file_upload') {
    return { label: 'File', tone: 'slate', kind: 'other_file' };
  }
  if (item.matchSource === 'resume_upload' || item.type === 'file') {
    return { label: 'Upload', tone: 'indigo', kind: 'resume_upload' };
  }
  if (item.matchSource === 'legal_declaration') {
    return { label: 'Legal', tone: 'amber', kind: 'legal' };
  }
  if (item.matchSource === 'manual_only_question') {
    return { label: 'Sensitive', tone: 'amber', kind: 'sensitive' };
  }
  if (item.matchSource === 'open_ended_question') {
    if (item.aiStatus === ANSWER_STATUS.READY && item.aiAnswer) {
      return {
        label: item.aiWarnings?.length ? 'AI warning' : 'AI draft',
        tone: item.aiWarnings?.length ? 'amber' : 'indigo',
        kind: 'ai_draft',
      };
    }
    if (item.aiStatus === ANSWER_STATUS.NEEDS_INPUT) {
      return { label: 'Needs info', tone: 'amber', kind: 'open_ended' };
    }
    return { label: 'Question', tone: 'indigo', kind: 'open_ended' };
  }
  if (item.status === MATCH_STATUS.CONFLICT_EXISTING) {
    return { label: 'Has value', tone: 'amber', kind: 'conflict' };
  }
  if (item.status === MATCH_STATUS.NEEDS_REVIEW) {
    return { label: 'Review', tone: 'amber', kind: 'review' };
  }
  return { label: 'Missing', tone: 'slate', kind: 'missing' };
}

/**
 * Partitions detected plan + latest fill outcomes into minimal UI buckets:
 * - needsInput: missing, ambiguous, sensitive, legal, open-ended/AI drafts, failed, and unsupported widgets
 * - filled: verified filled or already-populated fields (collapsed by default)
 * - skipped: low-confidence/unmatched fields (collapsed under details)
 */
export function partitionPlanForMinimalUi({
  plan = [],
  fillResults = [],
  unsupportedFields = [],
} = {}) {
  const resultById = new Map();
  for (const res of Array.isArray(fillResults) ? fillResults : []) {
    if (res?.fieldId) {
      resultById.set(res.fieldId, res);
    }
  }

  const needsInput = [];
  const filled = [];
  const skipped = [];

  for (const item of Array.isArray(plan) ? plan : []) {
    const outcomeEntry = resultById.get(item.fieldId) || null;

    if (
      outcomeEntry?.verified === true &&
      (outcomeEntry.outcome === FILL_OUTCOME.FILLED ||
        outcomeEntry.outcome === FILL_OUTCOME.ALREADY_POPULATED)
    ) {
      const usedValue =
        item.matchSource === 'open_ended_question' && item.aiAnswer
          ? item.aiAnswer
          : item.proposedValue || item.currentValue || '';
      filled.push({
        fieldId: item.fieldId,
        label: item.label,
        value: usedValue,
        matchSource: item.matchSource || null,
        outcome: outcomeEntry.outcome,
        reason: outcomeEntry.reason || '',
        allowSaveToMemory: item.matchSource === 'open_ended_question',
        aiEvidenceSources: item.aiEvidenceSources || [],
        aiMemoryReevaluated: Boolean(item.aiMemoryReevaluated),
      });
      continue;
    }

    if (
      item.status === MATCH_STATUS.ALREADY_POPULATED ||
      item.alreadyCompletedInSession
    ) {
      filled.push({
        fieldId: item.fieldId,
        label: item.label,
        value: item.currentValue || item.proposedValue || '',
        matchSource: item.matchSource || null,
        outcome: FILL_OUTCOME.ALREADY_POPULATED,
        reason: item.reason || 'Already populated.',
        allowSaveToMemory: false,
      });
      continue;
    }

    if (outcomeEntry?.outcome === FILL_OUTCOME.FAILED_VERIFICATION) {
      const badge = classifyAttentionBadge(item, outcomeEntry);
      needsInput.push({
        ...item,
        badgeLabel: badge.label,
        badgeTone: badge.tone,
        attentionKind: badge.kind,
        reason: outcomeEntry.reason || 'Verification failed. Complete manually on the page.',
        allowInlineFill: item.type !== 'file' && item.matchSource !== 'legal_declaration',
        allowSaveToMemory: item.matchSource === 'open_ended_question',
        initialDraft: item.aiAnswer || item.proposedValue || '',
      });
      continue;
    }

    if (
      item.status === MATCH_STATUS.MANUAL_ACTION_REQUIRED ||
      item.status === MATCH_STATUS.NEEDS_REVIEW ||
      item.status === MATCH_STATUS.CONFLICT_EXISTING
    ) {
      const badge = classifyAttentionBadge(item, outcomeEntry);
      const isFileOrLegal =
        item.type === 'file' ||
        item.matchSource === 'resume_upload' ||
        item.matchSource === 'legal_declaration';
      const isSensitive = item.matchSource === 'manual_only_question';
      const isOpenEnded = item.matchSource === 'open_ended_question';

      const displayReason = isOpenEnded && item.aiStatus === ANSWER_STATUS.NEEDS_INPUT
        ? (item.aiMissingInfo?.[0] || 'Insufficient verified evidence — please write your answer.')
        : isOpenEnded && item.aiStatus === ANSWER_STATUS.READY && item.aiAnswer
          ? `${Math.round(item.aiConfidence * 100)}% grounded${item.aiMemoryReevaluated ? ' · memory re-evaluated' : ''}${item.aiEvidenceSources?.length ? ` · ${item.aiEvidenceSources.slice(0, 2).join(', ')}` : ''}`
          : item.reason;

      needsInput.push({
        ...item,
        badgeLabel: badge.label,
        badgeTone: badge.tone,
        attentionKind: badge.kind,
        reason: displayReason,
        allowInlineFill: !isFileOrLegal,
        allowSaveToMemory: !isFileOrLegal && !isSensitive,
        initialDraft: isOpenEnded && item.aiStatus === ANSWER_STATUS.READY
          ? item.aiAnswer || ''
          : item.aiStatus === ANSWER_STATUS.READY && item.aiAnswer
            ? item.aiAnswer
            : item.status === MATCH_STATUS.NEEDS_REVIEW ||
                item.status === MATCH_STATUS.CONFLICT_EXISTING
              ? item.proposedValue || ''
              : '',
      });
      continue;
    }

    if (item.status === MATCH_STATUS.READY) {
      needsInput.push({
        ...item,
        badgeLabel: 'Ready',
        badgeTone: 'emerald',
        attentionKind: 'ready_pending',
        allowInlineFill: item.type !== 'file',
        allowSaveToMemory: false,
        initialDraft: item.proposedValue || '',
      });
      continue;
    }

    skipped.push({
      ...item,
      fieldId: item.fieldId,
      label: item.label,
      type: item.type,
      reason: item.reason || 'No confident match found.',
    });
  }

  for (const [idx, widget] of (Array.isArray(unsupportedFields) ? unsupportedFields : []).entries()) {
    needsInput.push({
      fieldId: `unsupported:${idx}:${widget.label || 'widget'}`,
      label: widget.label || 'Custom field',
      type: widget.role || 'custom',
      badgeLabel: 'Custom',
      badgeTone: 'slate',
      attentionKind: 'unsupported',
      reason: widget.reason || 'Custom widget requires manual input.',
      allowInlineFill: false,
      allowSaveToMemory: false,
      isUnsupportedWidget: true,
      initialDraft: '',
    });
  }

  return { needsInput, filled, skipped };
}

/**
 * Validates a user-entered inline answer before sending it to the page content script.
 */
export function validateManualInlineValue(item, rawValue) {
  if (!item || !item.fieldId || item.isUnsupportedWidget) {
    return { ok: false, error: 'Complete this custom field directly on the webpage.' };
  }
  if (item.type === 'file' || item.matchSource === 'resume_upload') {
    return { ok: false, error: 'Select your resume file manually on the webpage.' };
  }
  const probe = `${item.label || ''} ${item.matchSource || ''}`;
  if (item.type === 'checkbox' && LEGAL_CHECKBOX_PATTERNS.test(probe)) {
    return { ok: false, error: 'Legal agreements must be checked manually on the webpage.' };
  }

  const value = String(rawValue ?? '').trim();
  if (!value) {
    return { ok: false, error: 'Enter a value before clicking Fill.' };
  }
  if (item.type === 'number' && !/^-?\d+(?:\.\d+)?$/.test(value)) {
    return { ok: false, error: 'Enter a valid numeric value.' };
  }

  return { ok: true, value };
}

/**
 * Single source of truth for whether a content-script scan result represents a
 * real job application form that should automatically open Application Found.
 * Prevents status/navigation drift and avoids triggering on 1-input search bars.
 */
export function isDetectedApplicationForm(result) {
  if (!result || result.ok === false) return false;
  if (result.isApplicationPage === true) return true;
  const fields = Array.isArray(result.fields) ? result.fields : [];
  if (fields.length === 0) return false;
  const hasResumeOrCover = fields.some(
    (f) => f?.category === 'resume_upload' || f?.category === 'cover_letter'
  );
  if (hasResumeOrCover) return true;
  return fields.length >= 2 && Number(result.confidence || 0) >= 0.3;
}

/**
 * Determines whether opening the popup should automatically perform a fresh scan
 * (never clicks Next/Submit; always uses existing activeTab + scripting permissions).
 */
export function shouldAutoScanOnOpen({
  pageContext,
  restoredSession,
  cachedDetection,
} = {}) {
  if (!pageContext || pageContext.pageType !== 'web' || !pageContext.url) {
    return false;
  }
  if (!cachedDetection) {
    return true;
  }
  if (restoredSession && Object.keys(restoredSession.steps || {}).length > 0) {
    return true;
  }
  return false;
}
