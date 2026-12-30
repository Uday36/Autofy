import { EXTENSION_MESSAGES } from '../../../shared/constants.js';
import {
  classifyTabAccessError,
  hasSiteAccessPermission,
  isRestrictedBrowserUrl,
} from './permissions.js';
import { queryActiveBrowserTab } from './pageContext.js';

export const CONTENT_SCRIPT_FILE = 'content/contentScript.js';

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function hasChromeTabsApi(chromeApi) {
  return Boolean(chromeApi?.tabs && typeof chromeApi.tabs.query === 'function');
}

function hasScriptingApi(chromeApi) {
  return Boolean(chromeApi?.scripting && typeof chromeApi.scripting.executeScript === 'function');
}

function getActivePermissions(chromeApi) {
  try {
    return chromeApi?.runtime?.getManifest?.()?.permissions || [];
  } catch {
    return [];
  }
}

async function getActiveHttpTab(chromeApi = getChromeApi()) {
  if (!hasChromeTabsApi(chromeApi)) {
    return {
      ok: false,
      error: 'Form detection requires running Autofy as a Chrome extension.',
    };
  }

  let tab;
  try {
    tab = await queryActiveBrowserTab(chromeApi);
  } catch {
    return { ok: false, error: 'Unable to access the active browser tab.' };
  }

  if (!tab?.id) {
    return {
      ok: false,
      code: 'NO_TAB',
      error: 'No active browser tab found.',
    };
  }

  const candidateUrl = tab.url || tab.pendingUrl || '';
  if (!candidateUrl) {
    const granted = await hasSiteAccessPermission({ chromeApi });
    return {
      ok: false,
      tabId: tab.id,
      code: granted ? 'RESTRICTED_PAGE' : 'PERMISSION_REQUIRED',
      error: granted
        ? 'Chrome restricts extensions on this page.'
        : 'Allow one-time site access so Autofy can inspect job pages automatically.',
    };
  }

  if (isRestrictedBrowserUrl(candidateUrl)) {
    return {
      ok: false,
      tabId: tab.id,
      code: 'RESTRICTED_PAGE',
      error: 'Browser system pages and the Chrome Web Store cannot be scanned for job application forms.',
    };
  }

  let parsed;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return { ok: false, code: 'INVALID_URL', error: 'The active tab URL cannot be scanned.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      code: 'RESTRICTED_PAGE',
      error: 'Browser system pages cannot be scanned for job application forms.',
    };
  }

  return { ok: true, tab };
}

async function sendTabMessage(tabId, payload, chromeApi = getChromeApi()) {
  try {
    const response = await chromeApi.tabs.sendMessage(tabId, payload);
    return { ok: true, response };
  } catch (error) {
    return { ok: false, error };
  }
}

/**
 * Ensures the read-only content script is loaded in the active tab.
 * Uses popup `chrome.scripting` when available, otherwise falls back to the
 * background service worker (which also holds activeTab + scripting under MV3).
 */
export async function ensureContentScript(tabId, { chromeApi = getChromeApi() } = {}) {
  const ping = await sendTabMessage(tabId, { type: EXTENSION_MESSAGES.DETECTION_PING }, chromeApi);
  if (ping.ok && ping.response?.ok) {
    return { ok: true, via: 'already_injected' };
  }

  if (hasScriptingApi(chromeApi)) {
    try {
      await chromeApi.scripting.executeScript({
        target: { tabId },
        files: [CONTENT_SCRIPT_FILE],
      });
      return { ok: true, via: 'popup_scripting' };
    } catch (error) {
      const classified = classifyTabAccessError(error?.message || '');
      return {
        ok: false,
        code: classified.code,
        error: classified.message,
      };
    }
  }

  // Fallback to background service worker if popup context lacks chrome.scripting.
  if (chromeApi?.runtime && typeof chromeApi.runtime.sendMessage === 'function') {
    try {
      const response = await chromeApi.runtime.sendMessage({
        type: EXTENSION_MESSAGES.DETECTION_INJECT,
        tabId,
      });

      if (response?.ok) {
        return { ok: true, via: 'service_worker_scripting' };
      }

      if (response?.error) {
        return { ok: false, error: response.error, code: response.code };
      }
    } catch {
      // Fall through to accurate permission diagnostic below.
    }
  }

  const permissions = getActivePermissions(chromeApi);
  const hasScriptingPermission = permissions.includes('scripting');
  let manifestVersion = '';
  try {
    manifestVersion = chromeApi?.runtime?.getManifest?.()?.version || '';
  } catch {
    manifestVersion = '';
  }
  const versionNote = manifestVersion ? ` (version ${manifestVersion})` : '';

  return {
    ok: false,
    code: 'SCRIPTING_UNAVAILABLE',
    error: hasScriptingPermission
      ? 'Chrome scripting API is unavailable in this context. Close this popup, reload Autofy at chrome://extensions, and reopen it.'
      : `The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions${versionNote}.`,
  };
}

export async function runActivePageScan({ rescan = false } = {}) {
  const chromeApi = getChromeApi();
  const tabResult = await getActiveHttpTab(chromeApi);
  if (!tabResult.ok) {
    return tabResult;
  }

  const { tab } = tabResult;
  const injected = await ensureContentScript(tab.id, { chromeApi });
  if (!injected.ok) {
    return injected;
  }

  const msg = await sendTabMessage(
    tab.id,
    {
      type: rescan ? EXTENSION_MESSAGES.DETECTION_RESCAN : EXTENSION_MESSAGES.DETECTION_SCAN,
    },
    chromeApi
  );

  if (!msg.ok || !msg.response?.ok) {
    return {
      ok: false,
      error: msg.response?.error || 'Form scan did not return results.',
    };
  }

  return {
    ok: true,
    tabId: tab.id,
    result: msg.response,
    observing: Boolean(msg.response.observing),
  };
}

export async function getActivePageDetectionResults() {
  const chromeApi = getChromeApi();
  const tabResult = await getActiveHttpTab(chromeApi);
  if (!tabResult.ok) {
    return { ok: false, error: tabResult.error, silent: true };
  }

  const { tab } = tabResult;
  const msg = await sendTabMessage(
    tab.id,
    { type: EXTENSION_MESSAGES.DETECTION_GET_RESULTS },
    chromeApi
  );

  if (!msg.ok) {
    return { ok: true, tabId: tab.id, result: null, observing: false };
  }

  return {
    ok: true,
    tabId: tab.id,
    result: msg.response?.result || null,
    observing: Boolean(msg.response?.observing),
  };
}

export async function stopActivePageDetection() {
  const chromeApi = getChromeApi();
  const tabResult = await getActiveHttpTab(chromeApi);
  if (!tabResult.ok) {
    return tabResult;
  }

  const msg = await sendTabMessage(
    tabResult.tab.id,
    { type: EXTENSION_MESSAGES.DETECTION_STOP },
    chromeApi
  );

  if (!msg.ok) {
    return { ok: true, observing: false };
  }

  return { ok: true, observing: Boolean(msg.response?.observing) };
}
