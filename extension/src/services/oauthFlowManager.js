/**
 * Centralized Extension-Wide OAuth Flow Manager for Chrome MV3.
 *
 * Chrome permits ONLY ONE `chrome.identity.launchWebAuthFlow()` globally across the
 * entire extension at a time. This manager coordinates ALL Google Sign-In and Gmail
 * authorization requests to prevent:
 * - "Only one web auth flow is allowed at a time." errors
 * - Duplicate concurrent interactive OAuth windows
 * - Stale locks left behind after MV3 service worker suspension/restart
 * - Hung promises without timeouts
 *
 * Stores ONLY non-secret lock metadata `{ flowKey, ownerId, startedAt, expiresAt }`
 * in `chrome.storage.session`. NEVER stores access tokens, refresh tokens, or codes.
 */

const OAUTH_LOCK_STORAGE_KEY = 'autofy_oauth_flow_lock_v1';
const SILENT_TIMEOUT_MS = 15 * 1000;
const INTERACTIVE_TIMEOUT_MS = 120 * 1000;
const LEASE_BUFFER_MS = 10 * 1000;
const ALREADY_RUNNING_RETRY_DELAY_MS = 350;

let activeMemoryPromise = null;
let activeMemoryKey = '';
let activeOwnerId = '';

function getSessionStorage(override) {
  if (override) return override;
  if (typeof chrome !== 'undefined' && chrome.storage?.session?.get) {
    return chrome.storage.session;
  }
  return null;
}

export function isWebAuthFlowConflictError(message = '') {
  return String(message || '')
    .toLowerCase()
    .includes('only one web auth flow is allowed at a time');
}

function makeOwnerId() {
  return `owner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function readLease(storageArea, nowMs = Date.now()) {
  const area = getSessionStorage(storageArea);
  if (!area) return null;
  try {
    const res = await area.get(OAUTH_LOCK_STORAGE_KEY);
    const lease = res?.[OAUTH_LOCK_STORAGE_KEY];
    if (!lease || typeof lease !== 'object') return null;
    if (typeof lease.expiresAt !== 'number' || lease.expiresAt <= nowMs) {
      await area.remove(OAUTH_LOCK_STORAGE_KEY);
      return null;
    }
    return lease;
  } catch {
    return null;
  }
}

async function writeLease(lease, storageArea) {
  const area = getSessionStorage(storageArea);
  if (!area) return;
  try {
    await area.set({ [OAUTH_LOCK_STORAGE_KEY]: lease });
  } catch {
    // Non-fatal; in-memory mutex remains active.
  }
}

async function releaseLease(ownerId, storageArea) {
  const area = getSessionStorage(storageArea);
  if (!area) return;
  try {
    const res = await area.get(OAUTH_LOCK_STORAGE_KEY);
    const existing = res?.[OAUTH_LOCK_STORAGE_KEY];
    if (!existing || existing.ownerId === ownerId || existing.expiresAt <= Date.now()) {
      await area.remove(OAUTH_LOCK_STORAGE_KEY);
    }
  } catch {
    // Non-fatal.
  }
}

function withTimeout(promise, timeoutMs) {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error('Authorization window timed out. Please try again.');
      err.code = 'OAUTH_TIMEOUT';
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== null) clearTimeout(timerId);
  });
}

/**
 * Runs a single `chrome.identity.launchWebAuthFlow()` call under a global mutex
 * and session-storage lease. Concurrent requests with the same `flowKey` share
 * the active promise; conflicting flows fail fast with a clear actionable error.
 */
export async function runManagedWebAuthFlow({
  url,
  interactive = true,
  flowKey = 'default',
  timeoutMs = interactive ? INTERACTIVE_TIMEOUT_MS : SILENT_TIMEOUT_MS,
  identityApi = typeof chrome !== 'undefined' ? chrome.identity : null,
  storageArea = null,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = () => Date.now(),
} = {}) {
  if (!identityApi || typeof identityApi.launchWebAuthFlow !== 'function') {
    const err = new Error('Chrome Identity API is unavailable.');
    err.code = 'IDENTITY_UNAVAILABLE';
    throw err;
  }

  // Coalesce concurrent requests for the exact same flow synchronously BEFORE any await.
  if (activeMemoryPromise && activeMemoryKey === flowKey) {
    return activeMemoryPromise;
  }

  // Reject conflicting simultaneous flows synchronously BEFORE any await.
  if (activeMemoryPromise && activeMemoryKey !== flowKey) {
    const err = new Error('A Google sign-in window is already open. Complete or close it, then try again.');
    err.code = 'OAUTH_FLOW_IN_PROGRESS';
    throw err;
  }

  // Reserve the in-memory slot synchronously so parallel callers in the same tick cannot race.
  const ownerId = makeOwnerId();
  const currentTime = now();
  activeOwnerId = ownerId;
  activeMemoryKey = flowKey;

  const runner = (async () => {
    // Cross-restart stale-lock guard using chrome.storage.session.
    const existingLease = await readLease(storageArea, currentTime);
    if (existingLease && existingLease.ownerId !== ownerId) {
      if (activeOwnerId === ownerId) {
        activeMemoryPromise = null;
        activeMemoryKey = '';
        activeOwnerId = '';
      }
      const err = new Error('A Google sign-in window is already open. Complete or close it, then try again.');
      err.code = 'OAUTH_FLOW_IN_PROGRESS';
      throw err;
    }

    await writeLease(
      {
        flowKey,
        ownerId,
        startedAt: currentTime,
        expiresAt: currentTime + timeoutMs + LEASE_BUFFER_MS,
      },
      storageArea
    );

    const invokeOnce = () =>
      withTimeout(
        identityApi.launchWebAuthFlow({ url, interactive }),
        timeoutMs
      );

    try {
      return await invokeOnce();
    } catch (error) {
      // Chrome occasionally throws "Only one web auth flow is allowed at a time."
      // immediately after a previous silent probe closes. Retry once after a short settle.
      if (isWebAuthFlowConflictError(error?.message)) {
        await sleep(ALREADY_RUNNING_RETRY_DELAY_MS);
        try {
          return await invokeOnce();
        } catch (retryError) {
          if (isWebAuthFlowConflictError(retryError?.message)) {
            const friendly = new Error(
              'A Google sign-in window is already open. Complete or close it, then try again.'
            );
            friendly.code = 'OAUTH_FLOW_IN_PROGRESS';
            throw friendly;
          }
          throw retryError;
        }
      }
      throw error;
    } finally {
      await releaseLease(ownerId, storageArea);
      if (activeOwnerId === ownerId) {
        activeMemoryPromise = null;
        activeMemoryKey = '';
        activeOwnerId = '';
      }
    }
  })();

  activeMemoryPromise = runner;
  return runner;
}

export async function clearOAuthFlowLock({ storageArea = null } = {}) {
  activeMemoryPromise = null;
  activeMemoryKey = '';
  activeOwnerId = '';
  const area = getSessionStorage(storageArea);
  if (area) {
    try {
      await area.remove(OAUTH_LOCK_STORAGE_KEY);
    } catch {
      // Non-fatal.
    }
  }
}

export function __resetOAuthFlowManagerForTests() {
  activeMemoryPromise = null;
  activeMemoryKey = '';
  activeOwnerId = '';
}
