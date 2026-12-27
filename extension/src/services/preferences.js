import { AUTOFILL_MODES } from '../../../shared/constants.js';

const PREFERENCES_KEY = 'autofy_ui_preferences';

const VALID_AUTOFILL_MODES = new Set(Object.values(AUTOFILL_MODES));

export const DEFAULT_PREFERENCES = Object.freeze({
  confirmBeforeOverwrite: true,
  showCompletionHints: true,
  autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
  autofillConsentGranted: false,
  aiAnswersOptIn: false,
});

let memoryPreferences = { ...DEFAULT_PREFERENCES };

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function hasChromeStorage(chromeApi) {
  return Boolean(chromeApi?.storage && chromeApi.storage.local);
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

export async function getPreferences({ chromeApi = getChromeApi() } = {}) {
  if (!hasChromeStorage(chromeApi)) {
    return normalizeAutofillPreferences(memoryPreferences);
  }

  try {
    const result = await chromeApi.storage.local.get(PREFERENCES_KEY);
    return normalizeAutofillPreferences({
      ...DEFAULT_PREFERENCES,
      ...(result?.[PREFERENCES_KEY] || {}),
    });
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function savePreferences(partial = {}, { chromeApi = getChromeApi() } = {}) {
  const current = await getPreferences({ chromeApi });
  const next = normalizeAutofillPreferences({
    ...current,
    ...partial,
  });

  memoryPreferences = next;
  if (hasChromeStorage(chromeApi)) {
    await chromeApi.storage.local.set({ [PREFERENCES_KEY]: next });
  }
  return next;
}

export { AUTOFILL_MODES };
