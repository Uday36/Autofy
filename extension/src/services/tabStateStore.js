import { deriveOriginFromUrl } from '../content/multipage/progressStore.js';

export const TAB_STATES_STORAGE_KEY = 'autofy_tab_panel_states';
export const TAB_UI_STATES_STORAGE_KEY = 'autofy_tab_ui_states';
const TAB_STATE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const TAB_UI_STATE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_TAB_STATES = 15;
const MAX_TAB_UI_STATES = 40;

const VALID_ACTIVE_VIEWS = new Set(['fill', 'docs', 'library', 'profile', 'settings']);
const VALID_HOME_FEATURES = new Set(['job', 'found', 'fill', 'email', 'apply']);
const VALID_PROFILE_TABS = new Set(['profile', 'resume', 'answers']);

export const DEFAULT_TAB_UI_STATE = Object.freeze({
  activeView: 'fill',
  homeFeature: null,
  navHistory: [],
  profileInitialTab: 'profile',
  selectedJob: null,
  fillSessionContext: null,
  waitingForForm: false,
  dismissedDetectionKey: '',
  pastedJd: '',
});

// In-memory fallbacks used only in Node tests / standalone preview.
let memoryTabStates = {};
let memoryTabUiStates = {};
// Serializes read-modify-write operations inside the same JS context so rapid
// tab switches never overwrite one another's entries.
let uiWriteQueue = Promise.resolve();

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
  await clearTabUiState(tabId, { chromeApi });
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
  await clearAllTabUiStates({ chromeApi });
}

function pruneTabUiStates(rawMap = {}, nowMs = Date.now()) {
  const entries = Object.entries(rawMap || {}).filter(([, state]) => {
    if (!state || typeof state !== 'object') return false;
    const updatedMs = Number(state.updatedAtMs || Date.parse(state.updatedAt || ''));
    if (Number.isNaN(updatedMs)) return false;
    return nowMs - updatedMs <= TAB_UI_STATE_TTL_MS;
  });

  entries.sort(
    (a, b) =>
      Number(b[1].updatedAtMs || Date.parse(b[1].updatedAt || 0)) -
      Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );

  const kept = {};
  for (const [key, state] of entries.slice(0, MAX_TAB_UI_STATES)) {
    kept[key] = state;
  }
  return kept;
}

function normalizeNavHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter((entry) => entry && typeof entry === 'object')
    .slice(-20)
    .map((entry) => ({
      activeView: VALID_ACTIVE_VIEWS.has(entry.activeView) ? entry.activeView : 'fill',
      homeFeature: VALID_HOME_FEATURES.has(entry.homeFeature) ? entry.homeFeature : null,
      profileInitialTab: VALID_PROFILE_TABS.has(entry.profileInitialTab)
        ? entry.profileInitialTab
        : 'profile',
    }));
}

function compactFillSessionContext(ctx) {
  if (!ctx || typeof ctx !== 'object') return null;
  // Never force auto-start on reload or tab restore.
  const { autoStartFill: _omitAutoStart, detection, ...rest } = ctx;
  return {
    ...rest,
    ...(detection && typeof detection === 'object'
      ? {
          detection: {
            ok: Boolean(detection.ok),
            isApplicationPage: Boolean(detection.isApplicationPage),
            confidence: detection.confidence,
            jobTitle: detection.jobTitle || '',
            companyName: detection.companyName || '',
            stepInfo: detection.stepInfo || null,
            fields: Array.isArray(detection.fields)
              ? detection.fields.slice(0, 80).map((f) => ({
                  id: f?.id || '',
                  category: f?.category || 'unknown',
                  label: typeof f?.label === 'string' ? f.label.slice(0, 140) : '',
                  required: Boolean(f?.required),
                }))
              : [],
          },
        }
      : {}),
  };
}

/**
 * Normalizes a per-tab UI state object so invalid/corrupted values safely
 * default back to Fill Application Home without leaking across screens.
 */
export function normalizeTabUiState(raw = {}) {
  const safe = raw && typeof raw === 'object' ? raw : {};
  const activeView = VALID_ACTIVE_VIEWS.has(safe.activeView) ? safe.activeView : 'fill';
  const homeFeature =
    activeView === 'fill' && VALID_HOME_FEATURES.has(safe.homeFeature)
      ? safe.homeFeature
      : null;
  const profileInitialTab = VALID_PROFILE_TABS.has(safe.profileInitialTab)
    ? safe.profileInitialTab
    : 'profile';

  return {
    activeView,
    homeFeature,
    navHistory: normalizeNavHistory(safe.navHistory),
    profileInitialTab,
    selectedJob: safe.selectedJob && typeof safe.selectedJob === 'object' ? safe.selectedJob : null,
    fillSessionContext: compactFillSessionContext(safe.fillSessionContext),
    waitingForForm: Boolean(safe.waitingForForm),
    dismissedDetectionKey:
      typeof safe.dismissedDetectionKey === 'string' ? safe.dismissedDetectionKey.slice(0, 500) : '',
    pastedJd: typeof safe.pastedJd === 'string' ? safe.pastedJd.slice(0, 20000) : '',
  };
}

async function readAllTabUiStates(chromeApi = getChromeApi()) {
  const area = getStorageArea(chromeApi);
  if (!area) {
    return pruneTabUiStates(memoryTabUiStates);
  }
  try {
    const result = await area.get(TAB_UI_STATES_STORAGE_KEY);
    return pruneTabUiStates(result?.[TAB_UI_STATES_STORAGE_KEY] || {});
  } catch {
    return {};
  }
}

async function writeAllTabUiStates(map, chromeApi = getChromeApi()) {
  const pruned = pruneTabUiStates(map);
  memoryTabUiStates = pruned;
  const area = getStorageArea(chromeApi);
  if (area) {
    try {
      await area.set({ [TAB_UI_STATES_STORAGE_KEY]: pruned });
    } catch {
      // Ignore transient storage write errors.
    }
  }
  return pruned;
}

function enqueueUiWrite(task) {
  const run = uiWriteQueue.then(task, task);
  uiWriteQueue = run.catch(() => {});
  return run;
}

/**
 * Persists independent UI navigation/screen state for ONE browser tab.
 * Stored under its own key (`TAB_UI_STATES_STORAGE_KEY`) so background
 * service-worker detection writes can NEVER overwrite a tab's selected screen.
 */
export async function saveTabUiState(
  tabId,
  uiPatch = {},
  { userId = '', url = '', chromeApi, nowMs = Date.now(), replace = false } = {}
) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return null;
  }

  return enqueueUiWrite(async () => {
    const all = await readAllTabUiStates(chromeApi);
    const key = String(tabId);
    const prevRaw = all[key];
    const sameUser = !userId || !prevRaw?.userId || prevRaw.userId === userId;
    const prev = !replace && sameUser && prevRaw ? prevRaw : {};

    const nextUrl = url || uiPatch.url || prev.url || '';
    const nextOrigin = deriveOriginFromUrl(nextUrl) || prev.origin || null;

    const merged = normalizeTabUiState({
      ...DEFAULT_TAB_UI_STATE,
      ...prev,
      ...uiPatch,
    });

    const record = {
      ...merged,
      tabId,
      userId: userId || prev.userId || '',
      url: nextUrl,
      origin: nextOrigin,
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    };

    all[key] = record;
    await writeAllTabUiStates(all, chromeApi);
    return record;
  });
}

/**
 * Loads the independent UI state for ONE browser tab.
 * Returns `null` for genuinely new tabs (no saved entry) or mismatched users so
 * the caller initializes them cleanly on Fill Application Home.
 *
 * When a tab navigates to a DIFFERENT origin, page-specific auto-detected views
 * (`job` / `found`) reset back to Home (`null`), while explicit feature screens
 * (`email`, `apply`, `fill`, `docs`, `library`, `profile`, `settings`) stay open.
 */
export async function loadTabUiState(
  tabId,
  { userId = '', currentUrl = '', chromeApi } = {}
) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return null;
  }

  const all = await readAllTabUiStates(chromeApi);
  const saved = all[String(tabId)] || null;
  if (!saved) {
    return null;
  }

  if (userId && saved.userId && saved.userId !== userId) {
    return null;
  }

  const normalized = normalizeTabUiState(saved);
  const currentOrigin = deriveOriginFromUrl(currentUrl);
  const originChanged = Boolean(currentOrigin && saved.origin && saved.origin !== currentOrigin);

  if (originChanged) {
    const isPageScopedFeature =
      normalized.activeView === 'fill' &&
      (normalized.homeFeature === 'job' || normalized.homeFeature === 'found');
    return {
      ...normalized,
      homeFeature: isPageScopedFeature ? null : normalized.homeFeature,
      navHistory: isPageScopedFeature ? [] : normalized.navHistory,
      selectedJob: isPageScopedFeature ? null : normalized.selectedJob,
      fillSessionContext: isPageScopedFeature ? null : normalized.fillSessionContext,
      waitingForForm: false,
      dismissedDetectionKey: '',
      tabId,
      userId: saved.userId || '',
      url: currentUrl,
      origin: currentOrigin,
    };
  }

  return {
    ...normalized,
    tabId,
    userId: saved.userId || '',
    url: currentUrl || saved.url || '',
    origin: currentOrigin || saved.origin || null,
  };
}

export async function clearTabUiState(tabId, { chromeApi } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) {
    return;
  }
  await enqueueUiWrite(async () => {
    const all = await readAllTabUiStates(chromeApi);
    if (Object.prototype.hasOwnProperty.call(all, String(tabId))) {
      delete all[String(tabId)];
      await writeAllTabUiStates(all, chromeApi);
    }
  });
}

export async function clearAllTabUiStates({ chromeApi } = {}) {
  await enqueueUiWrite(async () => {
    memoryTabUiStates = {};
    const area = getStorageArea(chromeApi);
    if (area) {
      try {
        await area.remove(TAB_UI_STATES_STORAGE_KEY);
      } catch {
        // Ignore cleanup errors.
      }
    }
  });
}
