import { EXTENSION_MESSAGES } from '../../../shared/constants.js';
import {
  deriveOriginFromUrl,
  isSameOriginUrl,
} from '../content/multipage/progressStore.js';
import { ensureContentScript } from './formDetection.js';

export const MULTIPAGE_STORAGE_KEY = 'autofy_multipage_sessions';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_STORED_SESSIONS = 10;

// In-memory fallback used only during standalone Vite preview or Node unit tests.
let memorySessions = {};

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function hasChromeStorage(chromeApi) {
  return Boolean(chromeApi?.storage && chromeApi.storage.local);
}

function pruneSessions(rawMap = {}, nowMs = Date.now()) {
  const entries = Object.entries(rawMap || {}).filter(([, session]) => {
    if (!session || typeof session !== 'object') return false;
    const updatedMs = Date.parse(session.updatedAt || session.createdAt || '');
    if (Number.isNaN(updatedMs)) return false;
    return nowMs - updatedMs <= SESSION_TTL_MS;
  });

  entries.sort((a, b) => Date.parse(b[1].updatedAt || 0) - Date.parse(a[1].updatedAt || 0));
  const kept = {};
  for (const [key, session] of entries.slice(0, MAX_STORED_SESSIONS)) {
    kept[key] = session;
  }
  return kept;
}

async function readAllSessions(chromeApi = getChromeApi()) {
  if (!hasChromeStorage(chromeApi)) {
    return pruneSessions(memorySessions);
  }
  try {
    const result = await chromeApi.storage.local.get(MULTIPAGE_STORAGE_KEY);
    return pruneSessions(result?.[MULTIPAGE_STORAGE_KEY] || {});
  } catch {
    return {};
  }
}

async function writeAllSessions(sessionsMap, chromeApi = getChromeApi()) {
  const pruned = pruneSessions(sessionsMap);
  memorySessions = pruned;
  if (hasChromeStorage(chromeApi)) {
    try {
      await chromeApi.storage.local.set({ [MULTIPAGE_STORAGE_KEY]: pruned });
    } catch {
      // Ignore transient storage write errors so UI does not crash.
    }
  }
  return pruned;
}

/**
 * Loads the persisted multi-page session for a tab ONLY if the tab's current origin
 * matches the session origin (prevents cross-site session leakage).
 */
export async function loadMultiPageSession(tabId, currentUrl, { chromeApi } = {}) {
  if (!Number.isInteger(tabId)) return null;
  const origin = deriveOriginFromUrl(currentUrl);
  if (!origin) return null;

  const all = await readAllSessions(chromeApi);
  const session = all[String(tabId)] || null;
  if (!session) return null;

  if (session.origin !== origin) {
    return null;
  }
  return session;
}

export async function saveMultiPageSession(session, { chromeApi } = {}) {
  if (!session || !Number.isInteger(session.tabId) || !session.origin) {
    return null;
  }
  const all = await readAllSessions(chromeApi);
  all[String(session.tabId)] = session;
  await writeAllSessions(all, chromeApi);
  return session;
}

export async function clearMultiPageSession(tabId, { chromeApi } = {}) {
  if (!Number.isInteger(tabId)) return;
  const all = await readAllSessions(chromeApi);
  delete all[String(tabId)];
  await writeAllSessions(all, chromeApi);
}

/**
 * Scrolls to and outlines a navigation control ('next' | 'previous' | 'submit')
 * without clicking or submitting it.
 */
export async function focusNavigationControlOnTab(tabId, controlType, { chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.tabs || !tabId || !controlType) {
    return { ok: false };
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.MULTIPAGE_FOCUS_CONTROL,
      controlType,
    });
    return { ok: Boolean(response?.ok) };
  } catch {
    return { ok: false };
  }
}

/**
 * Waits safely for delayed dynamic rendering after the user clicks Next manually.
 */
export async function waitForStepTransitionOnTab(
  tabId,
  previousFingerprint,
  { timeoutMs = 3500, chromeApi = getChromeApi() } = {}
) {
  if (!chromeApi?.tabs || !tabId) {
    return { ok: false, error: 'Active browser tab is unavailable.' };
  }

  const injected = await ensureContentScript(tabId, { chromeApi });
  if (!injected.ok) {
    return injected;
  }

  try {
    const response = await chromeApi.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.MULTIPAGE_WAIT_TRANSITION,
      previousFingerprint,
      timeoutMs,
    });
    if (!response?.ok) {
      return {
        ok: false,
        error: response?.error || 'Unable to detect a new step yet.',
      };
    }
    return response;
  } catch {
    return {
      ok: false,
      error: 'Lost connection to the page. Click Rescan page to inspect the new step.',
    };
  }
}

/**
 * Safely navigates back to a saved same-origin step URL ONLY when explicitly
 * triggered by the user via "Take me there". Rejects cross-origin targets.
 */
export async function navigateTabToSavedStep(tabId, url, expectedOrigin, { chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.tabs?.update || !Number.isInteger(tabId)) {
    return { ok: false, error: 'Automatic navigation is unavailable in this context.' };
  }
  if (!isSameOriginUrl(url, expectedOrigin)) {
    return { ok: false, error: 'Blocked navigation to a different website origin.' };
  }

  try {
    await chromeApi.tabs.update(tabId, { active: true, url });
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to navigate automatically. Switch back to that step manually on the page.',
    };
  }
}
