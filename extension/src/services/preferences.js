import { AUTOFILL_MODES } from '../../../shared/constants.js';

const LEGACY_PREFERENCES_KEY = 'autofy_ui_preferences';
const PREFERENCES_KEY_PREFIX = 'autofy_ui_preferences:';

const VALID_AUTOFILL_MODES = new Set(Object.values(AUTOFILL_MODES));

export const DEFAULT_PREFERENCES = Object.freeze({
  confirmBeforeOverwrite: true,
  showCompletionHints: true,
  autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
  autofillConsentGranted: false,
  aiAnswersOptIn: false,
});

const memoryPreferencesByKey = new Map();

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function hasChromeStorage(chromeApi) {
  return Boolean(chromeApi?.storage && chromeApi.storage.local);
}

function storageKeyFor(userId = '') {
  const safe = String(userId || '').trim();
  return safe ? `${PREFERENCES_KEY_PREFIX}${safe}` : LEGACY_PREFERENCES_KEY;
}

/**
 * Validates autofillMode and guarantees `auto_with_ai_answers` can never be
 * active without an explicit separate `aiAnswersOptIn` flag.
 */
export function normalizeAutofillPreferences(raw = {}) {
  const aiAnswersOptIn = Boolean(raw.aiAnswersOptIn);
  const requestedMode = VALID_AUTOFILL_MODES.has(raw.autofillMode)
    ? raw.autofillMode
    : AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE;

  const autofillMode =
    requestedMode === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS && !aiAnswersOptIn
      ? AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE
      : requestedMode;

  return {
    confirmBeforeOverwrite: Boolean(raw.confirmBeforeOverwrite ?? DEFAULT_PREFERENCES.confirmBeforeOverwrite),
    showCompletionHints: Boolean(raw.showCompletionHints ?? DEFAULT_PREFERENCES.showCompletionHints),
    autofillMode,
    autofillConsentGranted: Boolean(raw.autofillConsentGranted),
    aiAnswersOptIn,
  };
}

export async function getPreferences({ userId = '', chromeApi = getChromeApi() } = {}) {
  const key = storageKeyFor(userId);
  if (!hasChromeStorage(chromeApi)) {
    const raw =
      memoryPreferencesByKey.get(key) ||
      (userId ? memoryPreferencesByKey.get(LEGACY_PREFERENCES_KEY) : null) ||
      DEFAULT_PREFERENCES;
    return normalizeAutofillPreferences(raw);
  }

  try {
    const keysToRead = userId ? [key, LEGACY_PREFERENCES_KEY] : [LEGACY_PREFERENCES_KEY];
    const result = await chromeApi.storage.local.get(keysToRead);
    const stored = result?.[key] || (userId ? result?.[LEGACY_PREFERENCES_KEY] : null);
    // Safe backward-compatible migration: copy legacy preferences once into user-scoped key
    // without deleting legacy data immediately so existing consent is preserved.
    if (userId && !result?.[key] && result?.[LEGACY_PREFERENCES_KEY]) {
      chromeApi.storage.local.set({ [key]: result[LEGACY_PREFERENCES_KEY] }).catch(() => {});
    }
    return normalizeAutofillPreferences({
      ...DEFAULT_PREFERENCES,
      ...(stored || {}),
    });
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function savePreferences(partial = {}, { userId = '', chromeApi = getChromeApi() } = {}) {
  const key = storageKeyFor(userId);
  const current = await getPreferences({ userId, chromeApi });
  const next = normalizeAutofillPreferences({
    ...current,
    ...partial,
  });

  memoryPreferencesByKey.set(key, next);
  if (hasChromeStorage(chromeApi)) {
    await chromeApi.storage.local.set({ [key]: next });
  }
  return next;
}

export { AUTOFILL_MODES };
