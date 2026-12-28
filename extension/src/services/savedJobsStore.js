const SAVED_JOBS_KEY_PREFIX = 'autofy_saved_jobs:';
const HIDDEN_JOBS_KEY_PREFIX = 'autofy_hidden_jobs:';
const MAX_SAVED_JOBS = 100;
const MAX_HIDDEN_JOBS = 200;

const memorySavedByUser = new Map();
const memoryHiddenByUser = new Map();

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function makeKey(prefix, userId) {
  const safe = String(userId || '').trim();
  return safe ? `${prefix}${safe}` : null;
}

function normalizeJobKey(jobOrUrl) {
  if (!jobOrUrl) return '';
  if (typeof jobOrUrl === 'string') return jobOrUrl.trim().toLowerCase();
  return String(jobOrUrl.url || jobOrUrl.id || '').trim().toLowerCase();
}

export async function getSavedJobs(userId, { chromeApi = getChromeApi() } = {}) {
  const key = makeKey(SAVED_JOBS_KEY_PREFIX, userId);
  if (!key) return [];
  if (!chromeApi?.storage?.local) {
    return [...(memorySavedByUser.get(key) || [])];
  }
  try {
    const res = await chromeApi.storage.local.get(key);
    const items = Array.isArray(res?.[key]) ? res[key] : [];
    return items.filter((item) => item && typeof item === 'object' && (item.url || item.id));
  } catch {
    return [];
  }
}

export async function toggleSavedJob(userId, job, { chromeApi = getChromeApi() } = {}) {
  const key = makeKey(SAVED_JOBS_KEY_PREFIX, userId);
  const jobKey = normalizeJobKey(job);
  if (!key || !jobKey) {
    return { saved: false, items: [] };
  }

  const existing = await getSavedJobs(userId, { chromeApi });
  const alreadyExists = existing.some((item) => normalizeJobKey(item) === jobKey);

  let next;
  let saved;
  if (alreadyExists) {
    next = existing.filter((item) => normalizeJobKey(item) !== jobKey);
    saved = false;
  } else {
    const compact = {
      id: String(job.id || job.url),
      title: String(job.title || '').trim(),
      company: String(job.company || '').trim(),
      location: String(job.location || '').trim(),
      salary: String(job.salary || '').trim(),
      jobType: String(job.jobType || '').trim(),
      postedAt: job.postedAt || null,
      closesAt: job.closesAt || null,
      url: String(job.url || '').trim(),
      source: String(job.source || '').trim(),
      tags: Array.isArray(job.tags) ? job.tags.slice(0, 8) : [],
      matchedSkills: Array.isArray(job.matchedSkills) ? job.matchedSkills.slice(0, 6) : [],
      skillBaseCount: Number(job.skillBaseCount) || 0,
      matchScore: Number(job.matchScore) || 0,
      descriptionExcerpt: String(job.descriptionExcerpt || '').slice(0, 320),
      savedAt: new Date().toISOString(),
    };
    next = [compact, ...existing].slice(0, MAX_SAVED_JOBS);
    saved = true;
  }

  memorySavedByUser.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore transient storage errors.
    }
  }
  return { saved, items: next };
}

export function isJobSaved(savedJobs = [], job) {
  const target = normalizeJobKey(job);
  if (!target || !Array.isArray(savedJobs)) return false;
  return savedJobs.some((item) => normalizeJobKey(item) === target);
}

export async function getHiddenJobKeys(userId, { chromeApi = getChromeApi() } = {}) {
  const key = makeKey(HIDDEN_JOBS_KEY_PREFIX, userId);
  if (!key) return [];
  if (!chromeApi?.storage?.local) {
    return [...(memoryHiddenByUser.get(key) || [])];
  }
  try {
    const res = await chromeApi.storage.local.get(key);
    return Array.isArray(res?.[key]) ? res[key].map(String) : [];
  } catch {
    return [];
  }
}

export async function hideJob(userId, job, { chromeApi = getChromeApi() } = {}) {
  const key = makeKey(HIDDEN_JOBS_KEY_PREFIX, userId);
  const jobKey = normalizeJobKey(job);
  if (!key || !jobKey) return [];
  const existing = await getHiddenJobKeys(userId, { chromeApi });
  if (existing.includes(jobKey)) return existing;
  const next = [jobKey, ...existing].slice(0, MAX_HIDDEN_JOBS);
  memoryHiddenByUser.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore transient storage errors.
    }
  }
  return next;
}

export function __resetSavedJobsMemoryForTests() {
  memorySavedByUser.clear();
  memoryHiddenByUser.clear();
}
