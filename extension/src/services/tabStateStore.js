import { deriveOriginFromUrl } from '../content/multipage/progressStore.js';

export const TAB_STATES_STORAGE_KEY = 'autofy_tab_panel_states';
const TAB_STATE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_TAB_STATES = 15;

// In-memory fallback used only in Node tests / standalone preview.
let memoryTabStates = {};

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

/**
 * Prefers chrome.storage.session so transient per-tab state survives MV3 service
 * worker suspension and side-panel reloads without writing ephemeral tab data to disk.
 * Falls back to chrome.storage.local only when storage.session is unavailable.
 */
function getStorageArea(chromeApi) {
  if (chromeApi?.storage?.session && typeof chromeApi.storage.session.get === 'function') {
    return chromeApi.storage.session;
  }
  if (chromeApi?.storage?.local && typeof chromeApi.storage.local.get === 'function') {
    return chromeApi.storage.local;
  }
  return null;
}

function pruneTabStates(rawMap = {}, nowMs = Date.now()) {
  const entries = Object.entries(rawMap || {}).filter(([, state]) => {
    if (!state || typeof state !== 'object') return false;
    const updatedMs = Number(state.updatedAtMs || Date.parse(state.updatedAt || ''));
    if (Number.isNaN(updatedMs)) return false;
    return nowMs - updatedMs <= TAB_STATE_TTL_MS;
  });

  entries.sort(
    (a, b) =>
      Number(b[1].updatedAtMs || Date.parse(b[1].updatedAt || 0)) -
      Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );

  const kept = {};
  for (const [key, state] of entries.slice(0, MAX_TAB_STATES)) {
    kept[key] = state;
  }
  return kept;
}

async function readAllTabStates(chromeApi = getChromeApi()) {
  const area = getStorageArea(chromeApi);
  if (!area) {
    return pruneTabStates(memoryTabStates);
  }
  try {
    const result = await area.get(TAB_STATES_STORAGE_KEY);
    return pruneTabStates(result?.[TAB_STATES_STORAGE_KEY] || {});
  } catch {
    return {};
  }
}

async function writeAllTabStates(map, chromeApi = getChromeApi()) {
  const pruned = pruneTabStates(map);
  memoryTabStates = pruned;
  const area = getStorageArea(chromeApi);
  if (area) {
    try {
      await area.set({ [TAB_STATES_STORAGE_KEY]: pruned });
    } catch {
      // Ignore transient storage write errors.
    }
  }
  return pruned;
}

/**
 * Saves isolated UI/automation state for a single browser tab.
 * Never writes raw passwords or secret tokens; stores only detection metadata,
 * fill verification results, and safe display context.
 */
export async function saveTabState(tabId, statePatch = {}, { chromeApi, nowMs = Date.now() } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return null;
  }

  const all = await readAllTabStates(chromeApi);
  const key = String(tabId);
  const prev = all[key] || {};
  const url = statePatch.url !== undefined ? statePatch.url : prev.url || '';
  const nextOrigin = statePatch.origin !== undefined
    ? statePatch.origin
    : deriveOriginFromUrl(url) || prev.origin || null;

  // If the tab navigated to a different origin, reset origin-scoped fields cleanly
  // so one site's job/application state can NEVER bleed into another.
  const originChanged = Boolean(prev.origin && nextOrigin && prev.origin !== nextOrigin);
  const base = originChanged ? {} : prev;

  const next = {
    ...base,
    ...statePatch,
    tabId,
    url,
    origin: nextOrigin,
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
  };

  all[key] = next;
  await writeAllTabStates(all, chromeApi);
  return next;
}

/**
 * Restores a tab's saved state ONLY if its stored origin matches `expectedUrl`
 * (when provided), preventing stale cross-origin leakage across reloads/navigation.
 */
export async function loadTabState(tabId, expectedUrl = '', { chromeApi } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return null;
  }

  const all = await readAllTabStates(chromeApi);
  const saved = all[String(tabId)] || null;
  if (!saved) {
    return null;
  }

  if (expectedUrl) {
    const expectedOrigin = deriveOriginFromUrl(expectedUrl);
    if (expectedOrigin && saved.origin && saved.origin !== expectedOrigin) {
      return null;
    }
  }

  return saved;
}

export async function clearTabState(tabId, { chromeApi } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return;
  }
  const all = await readAllTabStates(chromeApi);
  if (Object.prototype.hasOwnProperty.call(all, String(tabId))) {
    delete all[String(tabId)];
    await writeAllTabStates(all, chromeApi);
  }
}

export async function clearAllTabStates({ chromeApi } = {}) {
  memoryTabStates = {};
  const area = getStorageArea(chromeApi);
  if (area) {
    try {
      await area.remove(TAB_STATES_STORAGE_KEY);
    } catch {
      // Ignore cleanup errors.
    }
  }
}
