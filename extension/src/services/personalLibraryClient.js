import { fetchPersonalLibrarySnapshot } from './api.js';
import { AUTH_STORAGE_KEY, getStoredSession } from './authStorage.js';

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes — invalidated immediately on any mutation or logout!
const cacheByUser = new Map(); // userId -> { snapshot, cachedAtMs }
let lastActiveUserId = '';
let storageWatcherBound = false;

function bindAuthStorageWatcher() {
  if (storageWatcherBound) return;
  if (typeof chrome === 'undefined' || !chrome.storage?.onChanged?.addListener) return;
  storageWatcherBound = true;
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes?.[AUTH_STORAGE_KEY]) return;
    const prevUserId = String(changes[AUTH_STORAGE_KEY].oldValue?.user?.id || changes[AUTH_STORAGE_KEY].oldValue?.user?._id || '').trim();
    const nextUserId = String(changes[AUTH_STORAGE_KEY].newValue?.user?.id || changes[AUTH_STORAGE_KEY].newValue?.user?._id || '').trim();
    if (!nextUserId || (prevUserId && prevUserId !== nextUserId)) {
      cacheByUser.clear();
      lastActiveUserId = nextUserId;
    }
  });
}

async function resolveUserId(explicitUserId = '') {
  bindAuthStorageWatcher();
  const clean = String(explicitUserId || '').trim();
  if (clean) return clean;
  try {
    const session = await getStoredSession();
    return String(session?.user?.id || session?.user?._id || '').trim();
  } catch {
    return '';
  }
}

/**
 * Loads the authenticated user's Personal Answer Library snapshot safely with short
 * per-user caching.
 * - Strictly scoped by `userId` so one user can NEVER read another user's cached answers.
 * - Automatically invalidates on logout/account switch via storage watcher.
 * - Never returns stale cached data after 401/403 authentication errors or logout.
 * - NEVER throws on transient network/offline errors so workflows degrade gracefully.
 */
export async function loadPersonalLibrarySafe({ forceRefresh = false, userId = '' } = {}) {
  const resolvedUserId = await resolveUserId(userId);
  if (!resolvedUserId) {
    if (lastActiveUserId) {
      cacheByUser.clear();
      lastActiveUserId = '';
    }
    return null;
  }

  if (lastActiveUserId && lastActiveUserId !== resolvedUserId) {
    cacheByUser.delete(lastActiveUserId);
  }
  lastActiveUserId = resolvedUserId;

  const now = Date.now();
  const entry = cacheByUser.get(resolvedUserId);
  if (!forceRefresh && entry && now - entry.cachedAtMs < CACHE_TTL_MS) {
    return entry.snapshot;
  }
  try {
    const res = await fetchPersonalLibrarySnapshot();
    if (res?.ok && res.data && Array.isArray(res.data.questions)) {
      const snapshot = {
        questions: res.data.questions,
        answers: Array.isArray(res.data.answers) ? res.data.answers : [],
        links: Array.isArray(res.data.links) ? res.data.links : [],
      };
      cacheByUser.set(resolvedUserId, { snapshot, cachedAtMs: now });
      return snapshot;
    }
    if (res?.status === 401 || res?.status === 403) {
      cacheByUser.delete(resolvedUserId);
      return null;
    }
  } catch {
    // Optional dependency — degrade gracefully on transient network failure.
  }
  // Only return previously verified snapshot for THIS exact user on transient offline errors.
  return cacheByUser.get(resolvedUserId)?.snapshot || null;
}

/**
 * Call after any Question / Answer / Link / Seed mutation, logout, or account switch
 * so all workflows immediately pick up edits and never leak cached answers across users.
 */
export function invalidatePersonalLibraryCache(userId = '') {
  const clean = String(userId || '').trim();
  if (clean) {
    cacheByUser.delete(clean);
  } else {
    cacheByUser.clear();
  }
}
