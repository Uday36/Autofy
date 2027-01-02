import { EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { buildAutofillPlan } from '../content/autofill/fieldMatcher.js';
import { fetchAnswerMemories, fetchProfile } from './api.js';
import { ensureContentScript } from './formDetection.js';
import { loadPersonalLibrarySafe } from './personalLibraryClient.js';
import { getLocalSavedAnswers } from './userAnswersStore.js';

function getChromeApi() {
  return typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined;
}

/**
 * Loads the authenticated user's latest saved profile from GET /api/profile
 * and builds an autofill review plan against the Phase 6 detected fields.
 */
export async function prepareAutofillPlan({
  fields = [],
  hasUploadedResume = false,
  userId = '',
  answerMemories = null,
  personalLibrary = undefined,
  jobContext = {},
}) {
  const [profileResult, resolvedLibrary, resolvedMemories] = await Promise.all([
    fetchProfile(),
    personalLibrary !== undefined
      ? Promise.resolve(personalLibrary)
      : loadPersonalLibrarySafe({ userId }).catch(() => null),
    Array.isArray(answerMemories)
      ? Promise.resolve(answerMemories)
      : Promise.all([
          userId ? getLocalSavedAnswers(userId).catch(() => []) : Promise.resolve([]),
          fetchAnswerMemories(100).catch(() => null),
        ]).then(([localList, remoteRes]) => {
          const remoteList =
            remoteRes?.ok && Array.isArray(remoteRes.data?.items)
              ? remoteRes.data.items
              : [];
          return [...remoteList, ...localList];
        }),
  ]);
  if (!profileResult.ok) {
    return {
      ok: false,
      status: profileResult.status,
      error: profileResult.error || 'Unable to load your saved professional profile.',
    };
  }

  const profile = profileResult.data?.profile || null;
  const plan = buildAutofillPlan({
    fields,
    profile,
    answerMemories: resolvedMemories,
    personalLibrary: resolvedLibrary,
    jobContext,
    hasUploadedResume,
  });

  return {
    ok: true,
    profile,
    plan,
  };
}

export async function prepareFormScanOnTab(tabId) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId) {
    return {
      ok: false,
      error: 'Active browser tab is unavailable for scanning.',
    };
  }

  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) {
    return injected;
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_PREPARE_SCAN,
    });
    if (!response?.ok) {
      return {
        ok: false,
        error: response?.error || 'Could not scan the full application form.',
      };
    }
    return {
      ok: true,
      result: response,
      observing: Boolean(response.observing),
    };
  } catch {
    return {
      ok: false,
      error: 'Lost connection to the page while scanning.',
    };
  }
}

export async function executeAutofillOnTab(tabId, approvedItems, { monitorContext = null } = {}) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId) {
    return {
      ok: false,
      error: 'Active browser tab is unavailable for autofill.',
    };
  }

  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) {
    return injected;
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: approvedItems,
      ...(monitorContext ? { monitorContext } : {}),
    });

    if (!response?.ok) {
      return {
        ok: false,
        error: response?.error || 'Autofill could not be completed.',
      };
    }

    return {
      ok: true,
      summary: response.summary,
      results: response.results || [],
      monitoring: Boolean(response.monitoring),
    };
  } catch {
    return {
      ok: false,
      error: 'Lost connection to the page. Rescan the page and try again.',
    };
  }
}

export async function uploadFileOnTab(tabId, { fieldId, fileKind = 'resume', fileName, mimeType = 'application/pdf', base64Data }) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId || !fieldId) {
    return { ok: false, manualFallback: true, reason: 'Active browser tab is unavailable for file upload.' };
  }

  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) {
    return { ok: false, manualFallback: true, reason: injected.error || 'Could not access the page to upload the file.' };
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_UPLOAD_FILE,
      fieldId,
      fileKind,
      fileName,
      mimeType,
      base64Data,
    });
    if (!response?.ok) {
      return {
        ok: false,
        manualFallback: true,
        fileName: response?.fileName || fileName,
        reason: response?.reason || 'Automatic file upload was blocked. Please upload manually.',
      };
    }
    return response;
  } catch {
    return {
      ok: false,
      manualFallback: true,
      fileName,
      reason: 'Lost connection to the page while uploading the file. Please upload manually.',
    };
  }
}

export async function executeRepeatableSectionsOnTab(tabId, profile) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId || !profile) {
    return { ok: true, summary: { sectionsProcessed: 0, entriesAdded: 0, entriesFilled: 0, entriesFailed: 0 }, sections: [] };
  }

  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) {
    return injected;
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FILL_REPEATABLE,
      profile,
    });
    if (!response?.ok) {
      return {
        ok: false,
        error: response?.error || 'Could not fill repeatable sections.',
      };
    }
    return response;
  } catch {
    return {
      ok: false,
      error: 'Lost connection while adding repeatable entries.',
    };
  }
}

export async function stopAutofillOnTab(tabId) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId) {
    return { ok: true };
  }

  try {
    await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_STOP,
    });
  } catch {
    // Ignore if tab closed or script unloaded.
  }

  return { ok: true };
}

export async function focusFieldOnTab(
  tabId,
  fieldId,
  { attention = false, chipLabel = 'Answer it', stopMonitoring = false } = {}
) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId || !fieldId) {
    return { ok: false };
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FOCUS_FIELD,
      fieldId,
      attention,
      chipLabel,
      stopMonitoring,
    });
    return { ok: Boolean(response?.ok), monitoring: Boolean(response?.monitoring) };
  } catch {
    return { ok: false };
  }
}

export async function hideOverlayOnTab(tabId) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs || !tabId) {
    return { ok: true };
  }

  try {
    await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_HIDE_OVERLAY,
    });
  } catch {
    // Ignore if tab closed or script unloaded.
  }

  return { ok: true };
}
