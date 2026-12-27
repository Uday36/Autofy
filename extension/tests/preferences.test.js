import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AUTOFILL_MODES } from '../../shared/constants.js';
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  normalizeAutofillPreferences,
  savePreferences,
} from '../src/services/preferences.js';

function createMockChromeStorage(initial = {}) {
  const store = { ...initial };
  return {
    storage: {
      local: {
        async get(key) {
          return { [key]: store[key] };
        },
        async set(values) {
          Object.assign(store, values);
        },
      },
    },
    _store: store,
  };
}

describe('Autofill preferences & consent model', () => {
  it('defaults to auto_with_ai_answers internally with explicit consent and AI opt-in initially false', () => {
    assert.equal(DEFAULT_PREFERENCES.autofillMode, AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS);
    assert.equal(DEFAULT_PREFERENCES.autofillConsentGranted, false);
    assert.equal(DEFAULT_PREFERENCES.aiAnswersOptIn, false);
    assert.equal(DEFAULT_PREFERENCES.confirmBeforeOverwrite, true);
    assert.equal(DEFAULT_PREFERENCES.showCompletionHints, true);
  });

  it('prevents auto_with_ai_answers from activating without separate aiAnswersOptIn', () => {
    const blocked = normalizeAutofillPreferences({
      autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
      aiAnswersOptIn: false,
    });
    assert.equal(blocked.autofillMode, AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE);
    assert.equal(blocked.aiAnswersOptIn, false);

    const allowed = normalizeAutofillPreferences({
      autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
      aiAnswersOptIn: true,
    });
    assert.equal(allowed.autofillMode, AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS);
    assert.equal(allowed.aiAnswersOptIn, true);
  });

  it('falls back safely on invalid autofillMode values and persists via chrome.storage.local', async () => {
    const chromeApi = createMockChromeStorage();

    const initial = await getPreferences({ chromeApi });
    assert.equal(initial.autofillMode, AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE);
    assert.equal(initial.autofillConsentGranted, false);

    const invalid = await savePreferences({ autofillMode: 'auto_submit_all' }, { chromeApi });
    assert.equal(invalid.autofillMode, AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE);

    const consented = await savePreferences(
      { autofillConsentGranted: true, autofillMode: AUTOFILL_MODES.ASK_FIRST },
      { chromeApi }
    );
    assert.equal(consented.autofillConsentGranted, true);
    assert.equal(consented.autofillMode, AUTOFILL_MODES.ASK_FIRST);

    const reloaded = await getPreferences({ chromeApi });
    assert.equal(reloaded.autofillConsentGranted, true);
    assert.equal(reloaded.autofillMode, AUTOFILL_MODES.ASK_FIRST);

    const attemptedAiWithoutOptIn = await savePreferences(
      { autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS },
      { chromeApi }
    );
    assert.equal(attemptedAiWithoutOptIn.autofillMode, AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE);

    const aiEnabled = await savePreferences(
      { aiAnswersOptIn: true, autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS },
      { chromeApi }
    );
    assert.equal(aiEnabled.autofillMode, AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS);
    assert.equal(aiEnabled.aiAnswersOptIn, true);
  });
});
