import {
  FILL_OUTCOME,
  LEGAL_CHECKBOX_PATTERNS,
  MANUAL_ONLY_PATTERNS,
  MATCH_STATUS,
  OPEN_ENDED_QUESTION_PATTERNS,
} from '../content/autofill/autofillConstants.js';
import { deriveOriginFromUrl } from '../content/multipage/progressStore.js';
import { sanitizeStepUrl } from '../content/multipage/stepDetector.js';

const HISTORY_KEY_PREFIX = 'autofy_app_history:';
const AUTO_APPLY_HISTORY_KEY_PREFIX = 'autofy_auto_apply_history:';
const MAX_HISTORY_PER_USER = 20;

export const APPLICATION_WORKFLOWS = Object.freeze({
  FILL_ASSISTED: 'fill_assisted',
  AUTO_APPLY: 'auto_apply',
});

// In-memory fallback used only in Node unit tests / standalone Vite preview.
const memoryHistoryByUser = new Map();

const SAFE_REUSABLE_MATCH_SOURCES = new Set([
  'personal.firstName',
  'personal.lastName',
  'personal.fullName',
  'personal.email',
  'personal.phone',
  'personal.city',
  'personal.state',
  'personal.country',
  'personal.location',
  'personal.postalCode',
  'personal.address',
  'personal.linkedin',
  'personal.github',
  'personal.portfolio',
  'personal.website',
  'links.linkedin',
  'links.github',
  'links.portfolio',
  'links.website',
  'headline',
  'professional.headline',
  'professional.currentTitle',
]);

const CONTEXT_DEPENDENT_LABEL_PATTERNS =
  /\b(salary|ctc|compensation|expected pay|pay rate|hourly rate|notice period|joining date|start date|availab|relocat|work auth|authorized to work|visa|sponsor|citizenship|why (do you want|should we hire|this company|this role|join)|cover letter|tell us about yourself|describe your|relevant experience|strengths|weaknesses|agree|certify|declare|signature|acknowledge|consent|dob|birth|gender|pronoun|race|ethnic|veteran|disab|marital|criminal|background check|ssn|tax id|pan|aadhaar|passport|national id)\b/i;

const COMPANY_SPECIFIC_SOURCES = new Set([
  'open_ended_question',
  'manual_only_question',
  'legal_declaration',
  'cover_letter',
  'resume_upload',
]);

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function getStorageKey(userId, workflow = APPLICATION_WORKFLOWS.FILL_ASSISTED) {
  const safeId = String(userId || '').trim();
  if (!safeId) return null;
  const prefix =
    workflow === APPLICATION_WORKFLOWS.AUTO_APPLY
      ? AUTO_APPLY_HISTORY_KEY_PREFIX
      : HISTORY_KEY_PREFIX;
  return `${prefix}${safeId}`;
}

function normalizeLabel(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function isSensitiveOrContextDependent({ label = '', matchSource = '' } = {}) {
  if (COMPANY_SPECIFIC_SOURCES.has(matchSource)) {
    return { blocked: true, reason: 'Job-specific or manual-only field — never blindly reused.' };
  }
  const probe = `${label} ${matchSource}`;
  if (
    MANUAL_ONLY_PATTERNS.test(probe) ||
    LEGAL_CHECKBOX_PATTERNS.test(probe) ||
    OPEN_ENDED_QUESTION_PATTERNS.test(probe) ||
    CONTEXT_DEPENDENT_LABEL_PATTERNS.test(probe)
  ) {
    return {
      blocked: true,
      reason: 'Sensitive or context-dependent answer — confirm manually for each job.',
    };
  }
  return { blocked: false, reason: '' };
}

/**
 * Classifies a filled field into either safely reusable personal data or
 * context-dependent/sensitive (excluded from automatic reuse).
 */
export function classifyFieldForReuse(item = {}) {
  const label = String(item.label || '').trim();
  const matchSource = String(item.matchSource || '').trim();
  const value = String(item.value ?? '').trim();

  const check = isSensitiveOrContextDependent({ label, matchSource });
  if (check.blocked) {
    return { category: 'context_dependent', reason: check.reason };
  }

  if (!value || value.length > 240) {
    return { category: 'skip', reason: 'Empty or too long for safe reuse.' };
  }

  if (SAFE_REUSABLE_MATCH_SOURCES.has(matchSource)) {
    return { category: 'reusable_personal', reason: 'Reusable profile/contact field.' };
  }

  if (matchSource && !matchSource.startsWith('education.') && !matchSource.startsWith('experience.')) {
    return { category: 'skip', reason: 'Not marked safe for automatic cross-job reuse.' };
  }

  if (/^(education|experience)\./.test(matchSource)) {
    return { category: 'reusable_personal', reason: 'Verified background entry.' };
  }

  return { category: 'skip', reason: 'Context-dependent or custom field.' };
}

/**
 * Builds a clean, secret-free application history record from verified fill outcomes.
 * Never persists sensitive values or company-specific answers in `reusableFields`.
 */
export const APPLICATION_STATUS = Object.freeze({
  IN_PROGRESS: 'in_progress',
  NEEDS_ATTENTION: 'needs_attention',
  READY_TO_REVIEW: 'ready_to_review',
  SUBMITTED_BY_USER: 'submitted_by_user',
  SUBMITTED_CONFIRMED: 'submitted_confirmed',
  SUBMISSION_UNCONFIRMED: 'submission_unconfirmed',
  PAUSED: 'paused',
});

export function normalizeApplicationStatus(rawStatus = '') {
  switch (String(rawStatus || '').toLowerCase()) {
    case 'submitted_confirmed':
      return APPLICATION_STATUS.SUBMITTED_CONFIRMED;
    case 'submission_unconfirmed':
      return APPLICATION_STATUS.SUBMISSION_UNCONFIRMED;
    case 'submitted_by_user':
      return APPLICATION_STATUS.SUBMITTED_BY_USER;
    case 'paused':
      return APPLICATION_STATUS.PAUSED;
    case 'ready_to_review':
    case 'ready_to_submit':
    case 'completed':
      return APPLICATION_STATUS.READY_TO_REVIEW;
    case 'needs_attention':
    case 'incomplete':
    case 'failed':
      return APPLICATION_STATUS.NEEDS_ATTENTION;
    default:
      return APPLICATION_STATUS.IN_PROGRESS;
  }
}

export function buildApplicationRecord({
  userId,
  workflow = APPLICATION_WORKFLOWS.FILL_ASSISTED,
  url = '',
  domain = '',
  companyName = '',
  jobTitle = '',
  location = '',
  status = APPLICATION_STATUS.IN_PROGRESS,
  coverLetterStatus = 'none',
  pendingQuestionsCount = 0,
  resume = null,
  plan = [],
  fillResults = [],
  now = new Date().toISOString(),
} = {}) {
  const normalizedWorkflow =
    workflow === APPLICATION_WORKFLOWS.AUTO_APPLY
      ? APPLICATION_WORKFLOWS.AUTO_APPLY
      : APPLICATION_WORKFLOWS.FILL_ASSISTED;
  const safeUrl = sanitizeStepUrl(url) || '';
  const origin = deriveOriginFromUrl(url) || '';
  const planById = new Map();
  for (const item of Array.isArray(plan) ? plan : []) {
    if (item?.fieldId) planById.set(item.fieldId, item);
  }

  const reusableFields = [];
  const contextDependentFields = [];
  const seenReuseKeys = new Set();
  const seenContextLabels = new Set();

  let filledCount = 0;
  let skippedCount = 0;

  for (const result of Array.isArray(fillResults) ? fillResults : []) {
    if (!result?.fieldId) continue;
    const planItem = planById.get(result.fieldId) || {};
    const label = result.label || planItem.label || result.fieldId;
    const matchSource = result.matchSource || planItem.matchSource || '';
    const isVerifiedFill =
      result.verified === true &&
      (result.outcome === FILL_OUTCOME.FILLED || result.outcome === FILL_OUTCOME.ALREADY_POPULATED);

    if (isVerifiedFill) {
      filledCount += 1;
    } else {
      skippedCount += 1;
    }

    const value =
      result.filledValue ??
      planItem.aiAnswer ??
      planItem.proposedValue ??
      planItem.currentValue ??
      '';

    const classification = classifyFieldForReuse({ label, matchSource, value });
    if (classification.category === 'reusable_personal' && isVerifiedFill) {
      const dedupeKey = matchSource || normalizeLabel(label);
      if (dedupeKey && !seenReuseKeys.has(dedupeKey)) {
        seenReuseKeys.add(dedupeKey);
        reusableFields.push({
          fieldId: result.fieldId,
          label,
          matchSource,
          value: String(value).trim(),
          category: 'reusable_personal',
        });
      }
    } else if (classification.category === 'context_dependent') {
      const labelKey = normalizeLabel(label);
      if (labelKey && !seenContextLabels.has(labelKey)) {
        seenContextLabels.add(labelKey);
        contextDependentFields.push({
          label,
          matchSource,
          reason: classification.reason,
        });
      }
    }
  }

  // Deduplicate by origin + path so updating an in-progress application refreshes one card.
  const stablePathKey = safeUrl ? `${origin}:${new URL(safeUrl).pathname}` : `${domain}:${companyName}:${jobTitle}`;

  return {
    id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stableKey: stablePathKey,
    userId: String(userId || ''),
    companyName: String(companyName || '').trim() || null,
    jobTitle: String(jobTitle || '').trim() || null,
    location: String(location || '').trim() || null,
    url: safeUrl || null,
    origin: origin || null,
    domain: String(domain || '').trim() || null,
    date: now,
    lastActivity: now,
    status: normalizeApplicationStatus(status),
    coverLetterStatus,
    pendingQuestionsCount: Math.max(0, Number(pendingQuestionsCount) || 0),
    resumeRef: resume?.originalFileName
      ? {
          fileName: String(resume.originalFileName).slice(0, 120),
          uploadedAt: resume.uploadedAt || null,
        }
      : null,
    filledCount,
    skippedCount,
    reusableFields: reusableFields.slice(0, 25),
    contextDependentFields: contextDependentFields.slice(0, 15),
    workflow: normalizedWorkflow,
    source: normalizedWorkflow === APPLICATION_WORKFLOWS.AUTO_APPLY ? 'auto_apply_agent' : 'autofill_session',
  };
}

export async function getApplicationHistory(
  userId,
  { workflow = APPLICATION_WORKFLOWS.FILL_ASSISTED, chromeApi = getChromeApi() } = {}
) {
  const key = getStorageKey(userId, workflow);
  if (!key) return [];

  if (!chromeApi?.storage?.local) {
    return [...(memoryHistoryByUser.get(key) || [])];
  }

  try {
    const result = await chromeApi.storage.local.get(key);
    const items = Array.isArray(result?.[key]) ? result[key] : [];
    return items
      .filter((entry) => entry && typeof entry === 'object' && entry.id)
      .sort((a, b) => Date.parse(b.date || 0) - Date.parse(a.date || 0));
  } catch {
    return [];
  }
}

export async function saveApplicationRecord(
  userId,
  record,
  { workflow = record?.workflow || APPLICATION_WORKFLOWS.FILL_ASSISTED, chromeApi = getChromeApi() } = {}
) {
  const key = getStorageKey(userId, workflow);
  if (!key || !record || typeof record !== 'object') {
    return [];
  }

  const normalizedRecord = {
    ...record,
    workflow:
      workflow === APPLICATION_WORKFLOWS.AUTO_APPLY
        ? APPLICATION_WORKFLOWS.AUTO_APPLY
        : APPLICATION_WORKFLOWS.FILL_ASSISTED,
  };

  const existing = await getApplicationHistory(userId, { workflow, chromeApi });
  const filtered = existing.filter(
    (entry) => !(normalizedRecord.stableKey && entry.stableKey === normalizedRecord.stableKey)
  );
  const next = [normalizedRecord, ...filtered].slice(0, MAX_HISTORY_PER_USER);

  memoryHistoryByUser.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore transient storage write errors.
    }
  }
  return next;
}

export async function getLastApplication(userId, { excludeUrl = '', chromeApi = getChromeApi() } = {}) {
  const history = await getApplicationHistory(userId, { chromeApi });
  const excludeSafe = excludeUrl ? sanitizeStepUrl(excludeUrl) : '';

  return (
    history.find((entry) => {
      const hasReusable = Array.isArray(entry.reusableFields) && entry.reusableFields.length > 0;
      if (!hasReusable) return false;
      if (excludeSafe && entry.url && entry.url === excludeSafe) {
        return false;
      }
      return true;
    }) || null
  );
}

export async function updateApplicationStatus(
  userId,
  recordId,
  nextStatus,
  {
    workflow = APPLICATION_WORKFLOWS.FILL_ASSISTED,
    userConfirmed = false,
    chromeApi = getChromeApi(),
  } = {}
) {
  const key = getStorageKey(userId, workflow);
  if (!key || !recordId) return [];

  // Never allow marking an application submitted without explicit user confirmation.
  const normalized = normalizeApplicationStatus(nextStatus);
  if (normalized === APPLICATION_STATUS.SUBMITTED_BY_USER && !userConfirmed) {
    return getApplicationHistory(userId, { workflow, chromeApi });
  }

  const existing = await getApplicationHistory(userId, { workflow, chromeApi });
  const now = new Date().toISOString();
  const next = existing.map((entry) =>
    entry.id === recordId
      ? {
          ...entry,
          status: normalized,
          lastActivity: now,
          ...(normalized === APPLICATION_STATUS.SUBMITTED_BY_USER
            ? { submittedConfirmedAt: now }
            : {}),
        }
      : entry
  );

  memoryHistoryByUser.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}

export async function deleteApplicationRecord(
  userId,
  recordId,
  { workflow = APPLICATION_WORKFLOWS.FILL_ASSISTED, chromeApi = getChromeApi() } = {}
) {
  const key = getStorageKey(userId, workflow);
  if (!key || !recordId) return [];

  const existing = await getApplicationHistory(userId, { workflow, chromeApi });
  const next = existing.filter((entry) => entry.id !== recordId);

  memoryHistoryByUser.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}

export async function clearApplicationHistory(
  userId,
  { workflow = APPLICATION_WORKFLOWS.FILL_ASSISTED, chromeApi = getChromeApi() } = {}
) {
  const key = getStorageKey(userId, workflow);
  if (!key) return;
  memoryHistoryByUser.delete(key);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.remove(key);
    } catch {
      // Ignore storage errors.
    }
  }
}

/**
 * Checks whether the current job already appears in the user's application history
 * (strictly matching sanitized URL or exact normalized companyName + jobTitle).
 */
export function findExistingApplication(
  history = [],
  { url = '', companyName = '', jobTitle = '' } = {}
) {
  if (!Array.isArray(history) || history.length === 0) return null;
  const cleanUrl = url ? sanitizeStepUrl(url) : '';
  const compNorm = normalizeLabel(companyName);
  const roleNorm = normalizeLabel(jobTitle);

  return (
    history.find((entry) => {
      if (!entry) return false;
      if (cleanUrl && entry.url && entry.url === cleanUrl) {
        return true;
      }
      if (
        compNorm &&
        roleNorm &&
        normalizeLabel(entry.companyName) === compNorm &&
        normalizeLabel(entry.jobTitle) === roleNorm
      ) {
        return true;
      }
      return false;
    }) || null
  );
}

/**
 * Matches reusable fields from the previous application against the CURRENT page's
 * detected plan and profile, enforcing strict safety guards:
 * - Never auto-applies sensitive, legal, or company-specific answers.
 * - Never overwrites fields that already differ from the current user profile (protects manual edits).
 * - Requires explicit user confirmation in the preview card before applying anything.
 */
export function buildReusePreview({
  lastApp,
  currentPlan = [],
  profile = null,
} = {}) {
  if (!lastApp || !Array.isArray(lastApp.reusableFields)) {
    return {
      safeItems: [],
      protectedItems: [],
      contextWarnings: [],
      lastAppMeta: null,
    };
  }

  const bySource = new Map();
  const byLabel = new Map();
  for (const field of lastApp.reusableFields) {
    if (field.matchSource) bySource.set(field.matchSource, field);
    byLabel.set(normalizeLabel(field.label), field);
  }

  const safeItems = [];
  const protectedItems = [];
  const contextWarnings = Array.isArray(lastApp.contextDependentFields)
    ? lastApp.contextDependentFields.slice(0, 8)
    : [];

  for (const item of Array.isArray(currentPlan) ? currentPlan : []) {
    if (!item || item.alreadyCompletedInSession) continue;

    // Never reuse onto sensitive, legal, open-ended, or file inputs.
    const safetyCheck = isSensitiveOrContextDependent({
      label: item.label,
      matchSource: item.matchSource,
    });
    if (safetyCheck.blocked || item.type === 'file') {
      continue;
    }

    const match =
      (item.matchSource && bySource.get(item.matchSource)) ||
      byLabel.get(normalizeLabel(item.label)) ||
      null;

    if (!match || !match.value) continue;

    // Never overwrite a field that already has a value on the page.
    if (
      item.status === MATCH_STATUS.ALREADY_POPULATED ||
      item.status === MATCH_STATUS.CONFLICT_EXISTING ||
      (typeof item.currentValue === 'string' && item.currentValue.trim().length > 0)
    ) {
      protectedItems.push({
        fieldId: item.fieldId,
        label: item.label,
        value: match.value,
        reason: 'Page field already has a value — protected from overwrite.',
      });
      continue;
    }

    // Never silently override a newer/different value from the user's Profile.
    const profileValue = typeof item.proposedValue === 'string' ? item.proposedValue.trim() : '';
    const differsFromProfile = Boolean(
      profileValue && profileValue.toLowerCase() !== match.value.toLowerCase()
    );

    if (differsFromProfile) {
      protectedItems.push({
        fieldId: item.fieldId,
        label: item.label,
        value: match.value,
        profileValue,
        reason: 'Your saved profile has a different value — keeping profile data.',
      });
      continue;
    }

    safeItems.push({
      fieldId: item.fieldId,
      label: item.label,
      expectedType: item.expectedType || item.type || '',
      expectedName: item.expectedName || '',
      expectedLabel: item.expectedLabel || item.label || '',
      matchSource: item.matchSource || null,
      value: match.value,
      approved: true,
      outdated: Boolean(
        lastApp.date && Date.now() - Date.parse(lastApp.date) > 30 * 24 * 60 * 60 * 1000
      ),
    });
  }

  return {
    safeItems,
    protectedItems,
    contextWarnings,
    hasProfileData: Boolean(profile),
    lastAppMeta: {
      id: lastApp.id,
      companyName: lastApp.companyName,
      jobTitle: lastApp.jobTitle,
      domain: lastApp.domain,
      date: lastApp.date,
      status: lastApp.status,
      resumeFileName: lastApp.resumeRef?.fileName || null,
    },
  };
}
