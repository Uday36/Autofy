import { EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { ensureContentScript } from './formDetection.js';
import { queryActiveBrowserTab } from './pageContext.js';

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

/**
 * Extracts job description text and available metadata from the active tab on user request.
 * Reuses the existing activeTab + scripting content script injection flow.
 */
export async function focusApplyControlOnTab(tabId, { chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.tabs || !tabId) {
    return { ok: false, error: 'Active tab is unavailable.' };
  }
  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) return injected;
  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.JOB_FOCUS_APPLY_CONTROL,
    });
    return response?.ok
      ? { ok: true, label: response.label || 'Apply' }
      : { ok: false, error: response?.error || 'Apply button not found.' };
  } catch {
    return { ok: false, error: 'Could not reach the active page.' };
  }
}

export async function extractJobFromActiveTab({ chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.tabs || typeof chromeApi.tabs.query !== 'function') {
    return {
      ok: false,
      error: 'Page extraction requires running Autofy as a Chrome extension.',
    };
  }

  let tab;
  try {
    tab = await queryActiveBrowserTab(chromeApi);
  } catch {
    return { ok: false, error: 'Unable to access the active browser tab.' };
  }

  if (!tab?.id || !tab.url) {
    return { ok: false, error: 'Open a job posting tab before extracting details.' };
  }

  let parsed;
  try {
    parsed = new URL(tab.url);
  } catch {
    return { ok: false, error: 'The active tab URL cannot be inspected.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Browser system pages cannot be extracted.' };
  }

  const injected = await ensureContentScript(tab.id, { chromeApi });
  if (!injected.ok) {
    return injected;
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tab.id, {
      type: EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS,
    });
    if (!response?.ok) {
      return {
        ok: false,
        error: response?.error || 'Could not extract job details from this page.',
      };
    }
    return response;
  } catch {
    return {
      ok: false,
      error: 'Could not read the active page. Try pasting the job description manually.',
    };
  }
}
