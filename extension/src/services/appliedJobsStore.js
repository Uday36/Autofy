import { APPLIED_JOBS_TTL_MS } from '../../../shared/constants.js';
import { recordAppliedJob } from './api.js';
import { buildCanonicalJobKey } from './tabOperationHelper.js';

export const APPLIED_JOBS_STORAGE_PREFIX = 'autofy_applied_jobs_v1:';
const MAX_LOCAL_APPLIED = 200;

const memoryAppliedByUser = new Map();

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function keyFor(userId) {
  const safe = String(userId || '').trim();
  return safe ? `${APPLIED_JOBS_STORAGE_PREFIX}${safe}` : null;
}

export function pruneExpiredAppliedJobs(list = [], nowMs = Date.now()) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => {
      if (!item || item.status !== 'submitted_confirmed') return false;
      const expMs = Number(item.expiresAtMs || Date.parse(item.expiresAt || ''));
      if (!Number.isFinite(expMs)) {
        const appMs = Date.parse(item.appliedAt || '');
        if (!Number.isFinite(appMs)) return false;
        return appMs + APPLIED_JOBS_TTL_MS > nowMs;
      }
      return expMs > nowMs;
    })
    .sort((a, b) => (Date.parse(b.appliedAt || '') || 0) - (Date.parse(a.appliedAt || '') || 0))
    .slice(0, MAX_LOCAL_APPLIED);
}

/**
 * Lists ONLY genuinely confirmed, non-expired (within 3-day TTL) applied jobs for a user.
 */
export async function listConfirmedAppliedJobs(
  userId,
  { chromeApi = getChromeApi(), nowMs = Date.now() } = {}
) {
  const key = keyFor(userId);
  if (!key) return [];
  let raw = [];
  if (chromeApi?.storage?.local?.get) {
    try {
      const res = await chromeApi.storage.local.get(key);
      raw = Array.isArray(res?.[key]) ? res[key] : [];
    } catch {
      raw = memoryAppliedByUser.get(key) || [];
    }
  } else {
    raw = memoryAppliedByUser.get(key) || [];
  }

  const pruned = pruneExpiredAppliedJobs(raw, nowMs);
  if (pruned.length !== raw.length && chromeApi?.storage?.local?.set) {
    try {
      await chromeApi.storage.local.set({ [key]: pruned });
    } catch {
      // Ignore transient storage errors.
    }
  }
  memoryAppliedByUser.set(key, pruned);
  return pruned;
}

export async function hasAppliedToJob(
  userId,
  { url = '', company = '', title = '' } = {},
  opts = {}
) {
  const jobKey = buildCanonicalJobKey({ url, company, title });
  if (!jobKey) return false;
  const list = await listConfirmedAppliedJobs(userId, opts);
  return list.some((item) => item.jobKey === jobKey);
}

/**
 * Records a strictly CONFIRMED submission with a 3-day expiration timestamp.
 * Refuses unconfirmed records so discovered/filled/review jobs never enter Applied Jobs.
 */
export async function saveConfirmedAppliedJob(
  userId,
  {
    jobTitle = '',
    companyName = '',
    portal = '',
    jobUrl = '',
    confirmationText = '',
    confirmed = false,
    appliedAt = new Date().toISOString(),
  } = {},
  { chromeApi = getChromeApi(), syncBackend = false } = {}
) {
  if (!confirmed) {
    return { ok: false, error: 'Only confirmed submissions can be added to Applied Jobs.' };
  }
  const key = keyFor(userId);
  if (!key) {
    return { ok: false, error: 'Missing user identifier.' };
  }
  const jobKey = buildCanonicalJobKey({ url: jobUrl, company: companyName, title: jobTitle });
  if (!jobKey) {
    return { ok: false, error: 'Missing canonical job identifier.' };
  }

  const appliedMs = Date.parse(appliedAt) || Date.now();
  const expiresMs = appliedMs + APPLIED_JOBS_TTL_MS;
  const record = {
    id: `applied_${appliedMs}_${Math.random().toString(36).slice(2, 7)}`,
    jobKey,
    jobTitle: String(jobTitle || '').trim().slice(0, 220),
    companyName: String(companyName || '').trim().slice(0, 180),
    portal: String(portal || '').trim().slice(0, 120),
    jobUrl: String(jobUrl || '').trim().slice(0, 900),
    status: 'submitted_confirmed',
    confirmationText: String(confirmationText || '').trim().slice(0, 300),
    appliedAt: new Date(appliedMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    expiresAtMs: expiresMs,
  };

  const existing = await listConfirmedAppliedJobs(userId, { chromeApi, nowMs: Date.now() });
  const next = pruneExpiredAppliedJobs([
    record,
    ...existing.filter((item) => item.jobKey !== jobKey),
  ]);

  memoryAppliedByUser.set(key, next);
  if (chromeApi?.storage?.local?.set) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore transient storage errors.
    }
  }

  if (syncBackend) {
    Promise.resolve()
      .then(() =>
        recordAppliedJob({
          jobKey,
          jobTitle: record.jobTitle,
          companyName: record.companyName,
          portal: record.portal,
          jobUrl: record.jobUrl,
          confirmationText: record.confirmationText,
          confirmed: true,
          appliedAt: record.appliedAt,
        })
      )
      .catch(() => {});
  }

  return { ok: true, record };
}
