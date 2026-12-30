import { fetchPersonalLibrarySnapshot } from './api.js';

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes — invalidated immediately on any mutation!
let cachedSnapshot = null;
let cachedAtMs = 0;

/**
 * Loads the authenticated user's Personal Answer Library snapshot safely with short caching.
 * Strictly optional: NEVER throws and returns null on API error, timeout, or offline state
 * so Fill Application, Auto Apply, and Tailor & Apply continue uninterrupted.
 */
export async function loadPersonalLibrarySafe({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedSnapshot && now - cachedAtMs < CACHE_TTL_MS) {
    return cachedSnapshot;
  }
  try {
    const res = await fetchPersonalLibrarySnapshot();
    if (res?.ok && res.data && Array.isArray(res.data.questions)) {
      cachedSnapshot = {
        questions: res.data.questions,
        answers: Array.isArray(res.data.answers) ? res.data.answers : [],
        links: Array.isArray(res.data.links) ? res.data.links : [],
      };
      cachedAtMs = now;
      return cachedSnapshot;
    }
  } catch {
    // Optional dependency — degrade gracefully.
  }
  return cachedSnapshot || null;
}

/**
 * Call after any Question / Answer / Link / Seed mutation so all workflows
 * immediately pick up edits and respect deletions.
 */
export function invalidatePersonalLibraryCache() {
  cachedSnapshot = null;
  cachedAtMs = 0;
}
