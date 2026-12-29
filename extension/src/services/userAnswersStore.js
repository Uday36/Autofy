/**
 * Per-user local store for reusable answers & non-regulated application preferences
 * explicitly entered and approved by the user (e.g., internship availability,
 * duration, joining timeline, willingness to relocate, phone number, college).
 *
 * Strictly NEVER stores passwords, OTPs, payment details, government IDs,
 * demographics/EEO, criminal history, or legal consent declarations.
 */

import {
  analyzeQuestionSemantics,
  findSemanticMemoryMatches,
  normalizeQuestionText,
} from '../../../shared/answerSemantics.js';

const STORAGE_KEY_PREFIX = 'autofy_local_saved_answers_v1:';
const MAX_SAVED_ENTRIES = 100;

const STRICT_BLOCK_REGEX = new RegExp(
  [
    '\\bpassword\\b',
    '\\bpasscode\\b',
    '\\botp\\b',
    '\\bverification\\s*code\\b',
    '\\bcvv\\b',
    '\\bcvc\\b',
    '\\bcredit\\s*card\\b',
    '\\bdebit\\s*card\\b',
    '\\bbank\\s*account\\b',
    '\\bssn\\b',
    '\\bsocial\\s*security\\b',
    '\\bsocial\\s*insurance\\b',
    '\\baadhaar\\b',
    '\\bpan\\s*(?:card|number|no|id)\\b',
    '\\bpassport\\b',
    '\\btax\\s*id\\b',
    '\\btin\\b',
    '\\bein\\b',
    '\\bsin\\b',
    '\\bbvn\\b',
    '\\bnin\\b',
    '\\bdate\\s*of\\s*birth\\b',
    '\\bdob\\b',
    '\\bgender\\b',
    '\\bsex\\b',
    '\\bsexual\\s*orientation\\b',
    '\\brace\\b',
    '\\bethnicity\\b',
    '\\bdisability\\b',
    '\\bveteran\\b',
    '\\beeo\\b',
    '\\bdemographic\\b',
    '\\bmarital\\s*status\\b',
    '\\bcriminal\\b',
    '\\bfelony\\b',
    '\\bconviction\\b',
    '\\bprivacy\\s*policy\\b',
    '\\bterms\\s*(?:and|&)\\s*conditions\\b',
    '\\bi\\s+agree\\b',
    '\\bi\\s+certify\\b',
  ].join('|'),
  'i'
);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'this', 'that', 'are', 'our', 'about',
  'what', 'why', 'how', 'please', 'enter', 'provide', 'share', 'write', 'select',
  'choose', 'give', 'have', 'from', 'into', 'would', 'will', 'can', 'does', 'here',
]);

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function getStorageKey(userId) {
  return `${STORAGE_KEY_PREFIX}${String(userId || 'anon').trim()}`;
}

export function normalizeQuestionKey(text = '') {
  return normalizeQuestionText(text);
}

function tokenizeQuestion(text = '') {
  return new Set(
    normalizeQuestionKey(text)
      .split(' ')
      .filter((word) => word.length >= 2 && !STOP_WORDS.has(word))
  );
}

/**
 * Returns true if saving this question locally would violate privacy/security rules.
 */
export function isBlockedFromLocalMemory(questionText = '') {
  return STRICT_BLOCK_REGEX.test(String(questionText || ''));
}

export async function getLocalSavedAnswers(userId, { chromeApi = getChromeApi() } = {}) {
  if (!userId || !chromeApi?.storage?.local) return [];
  try {
    const key = getStorageKey(userId);
    const data = await chromeApi.storage.local.get(key);
    const list = Array.isArray(data?.[key]) ? data[key] : [];
    return list.filter((entry) => entry?.questionText && entry?.answerText && !isBlockedFromLocalMemory(entry.questionText));
  } catch {
    return [];
  }
}

export async function saveLocalSavedAnswer(
  userId,
  { questionText, answerText, fieldType = 'text' },
  { chromeApi = getChromeApi() } = {}
) {
  const cleanQ = String(questionText || '').trim().slice(0, 400);
  const cleanA = String(answerText || '').trim().slice(0, 2500);
  if (!userId || !cleanQ || !cleanA || !chromeApi?.storage?.local) {
    return { ok: false, error: 'Missing required answer details.' };
  }
  if (isBlockedFromLocalMemory(cleanQ)) {
    return {
      ok: false,
      error: 'Sensitive personal, government ID, demographic, or legal answers are not saved automatically.',
    };
  }

  const key = getStorageKey(userId);
  const normalized = normalizeQuestionKey(cleanQ);
  const semantics = analyzeQuestionSemantics(cleanQ);
  const existing = await getLocalSavedAnswers(userId, { chromeApi });
  const now = new Date().toISOString();

  const updatedEntry = {
    id: `local:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    questionText: cleanQ,
    normalizedKey: normalized,
    normalizedTopic: semantics.normalizedTopic,
    normalizedMeaning: semantics.normalizedMeaning,
    category: semantics.category,
    contextKey: semantics.contextKey,
    verificationStatus: 'user_confirmed',
    answerText: cleanA,
    fieldType,
    source: 'local_memory',
    updatedAt: now,
  };

  const next = [
    updatedEntry,
    ...existing.filter(
      (item) =>
        !(
          normalizeQuestionKey(item.questionText) === normalized ||
          (semantics.normalizedTopic !== 'general_question' &&
            item.normalizedMeaning === semantics.normalizedMeaning &&
            (item.contextKey || '') === (semantics.contextKey || ''))
        )
    ),
  ].slice(0, MAX_SAVED_ENTRIES);

  await chromeApi.storage.local.set({ [key]: next });
  return { ok: true, entry: updatedEntry };
}

export async function updateLocalSavedAnswer(
  userId,
  id,
  patch = {},
  { chromeApi = getChromeApi() } = {}
) {
  if (!userId || !id || !chromeApi?.storage?.local) {
    return { ok: false, error: 'Missing required answer details.' };
  }
  const key = getStorageKey(userId);
  const existing = await getLocalSavedAnswers(userId, { chromeApi });
  const idx = existing.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Saved answer not found.' };
  }

  const prev = existing[idx];
  const nextQ = patch.questionText !== undefined ? String(patch.questionText).trim().slice(0, 400) : prev.questionText;
  const nextA = patch.answerText !== undefined ? String(patch.answerText).trim().slice(0, 2500) : prev.answerText;
  if (!nextQ || !nextA) {
    return { ok: false, error: 'Question and answer cannot be empty.' };
  }
  if (isBlockedFromLocalMemory(nextQ)) {
    return { ok: false, error: 'Sensitive personal, government ID, demographic, or legal answers are not saved.' };
  }

  const semantics = analyzeQuestionSemantics(nextQ);
  const updated = {
    ...prev,
    questionText: nextQ,
    normalizedKey: normalizeQuestionKey(nextQ),
    normalizedTopic: semantics.normalizedTopic,
    normalizedMeaning: semantics.normalizedMeaning,
    category: semantics.category,
    contextKey: semantics.contextKey,
    verificationStatus: 'edited',
    answerText: nextA,
    updatedAt: new Date().toISOString(),
  };

  const next = [...existing];
  next[idx] = updated;
  await chromeApi.storage.local.set({ [key]: next });
  return { ok: true, entry: updated };
}

export async function deleteLocalSavedAnswer(userId, id, { chromeApi = getChromeApi() } = {}) {
  if (!userId || !id || !chromeApi?.storage?.local) {
    return { ok: false };
  }
  const key = getStorageKey(userId);
  const existing = await getLocalSavedAnswers(userId, { chromeApi });
  const next = existing.filter((item) => item.id !== id);
  await chromeApi.storage.local.set({ [key]: next });
  return { ok: true };
}

export async function clearLocalSavedAnswers(userId, { chromeApi = getChromeApi() } = {}) {
  if (!userId || !chromeApi?.storage?.local) return;
  try {
    await chromeApi.storage.local.remove(getStorageKey(userId));
  } catch {
    // Ignore storage cleanup errors.
  }
}

/**
 * Finds the single best semantically compatible saved answer (from backend
 * AnswerMemory and/or local saved answers) for a form question.
 * Returns `null` when similarity is weak or contexts conflict (e.g., India vs US,
 * authorization vs sponsorship, Java vs JavaScript, expected vs current salary).
 */
export function findBestSavedAnswerMatch(questionText = '', savedAnswers = []) {
  const hits = findSemanticMemoryMatches(questionText, savedAnswers, {
    minScore: 0.72,
    allowTopicMatch: false,
    limit: 1,
    isBlockedFn: isBlockedFromLocalMemory,
  });
  return hits[0] || null;
}
