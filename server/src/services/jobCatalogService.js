import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { DiscoveredJob } from '../models/DiscoveredJob.js';
import { DiscoveryRun } from '../models/DiscoveryRun.js';
import { GREENHOUSE_COMPANIES } from './jobSources/greenhouseSource.js';
import { LEVER_COMPANIES } from './jobSources/leverSource.js';
import { ASHBY_COMPANIES } from './jobSources/ashbySource.js';
import { SMARTRECRUITERS_COMPANIES } from './jobSources/smartRecruitersSource.js';
import { WORKDAY_TENANTS } from './jobSources/workdaySource.js';
import { WORKABLE_COMPANIES } from './jobSources/workableSource.js';
import { SOURCE_ADAPTERS } from './jobSources/index.js';
import { sanitizeHttpUrl } from './jobSources/sourceHelpers.js';
import { getRegisteredCompaniesForAts } from './discovery/atsConnectorHelpers.js';
import { deduplicateJobBatch } from './discovery/jobDeduplicator.js';
import { normalizeDiscoveredJob } from './discovery/jobNormalizer.js';
import { classifyFreshnessOutcome } from './discovery/freshnessService.js';
import { updateSourceHealth } from './discovery/sourceRegistryService.js';

const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours — polite on public APIs & free Render
const AVAILABILITY_TIMEOUT_MS = 6000;

const ATS_FALLBACK_COMPANIES = {
  greenhouse: GREENHOUSE_COMPANIES,
  lever: LEVER_COMPANIES,
  ashby: ASHBY_COMPANIES,
  smartrecruiters: SMARTRECRUITERS_COMPANIES,
  workday: WORKDAY_TENANTS,
  workable: WORKABLE_COMPANIES,
};

let refreshTimer = null;
let refreshInFlight = null;

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

async function resolveAdapterFetchArgs(adapter, fetchImpl) {
  const args = { fetchImpl };
  if (adapter?.id && ATS_FALLBACK_COMPANIES[adapter.id]) {
    const companies = await getRegisteredCompaniesForAts(
      adapter.id,
      ATS_FALLBACK_COMPANIES[adapter.id]
    );
    if (adapter.id === 'workday') {
      args.tenants = companies;
    } else {
      args.companies = companies;
    }
  }
  return args;
}

/**
 * Syncs a single job source adapter through the canonical normalization, multi-signal
 * deduplication, and honest freshness pipeline.
 */
export async function syncSingleSourceCatalog(
  adapter,
  {
    JobModel = DiscoveredJob,
    fetchImpl = globalThis.fetch,
    now = new Date(),
  } = {}
) {
  if (!adapter || typeof adapter.fetch !== 'function') {
    return { ok: false, error: 'Invalid adapter', fetchedCount: 0, normalizedCount: 0, upserted: 0, mergedDuplicates: 0, closed: 0 };
  }

  const fetchArgs = await resolveAdapterFetchArgs(adapter, fetchImpl);
  const outcome = await adapter.fetch(fetchArgs);
  const { jobs = [], totalAvailable = jobs.length, completeSnapshot = false } = outcome || {};

  const normalized = [];
  for (const raw of jobs) {
    const norm = normalizeDiscoveredJob(raw, { sourceMeta: adapter, now });
    if (norm) normalized.push(norm);
  }

  const { jobs: deduped, mergedDuplicates } = deduplicateJobBatch(normalized, now);

  const activeIds = [];
  const ops = [];
  for (const job of deduped) {
    if (!job?.externalId || !job?.applyUrl) continue;
    activeIds.push(job.externalId);
    const { firstSeenAt, ...mutableFields } = job;
    ops.push({
      updateOne: {
        filter: { sourceId: adapter.id, externalId: job.externalId },
        update: {
          $set: mutableFields,
          $setOnInsert: { firstSeenAt: firstSeenAt || now },
        },
        upsert: true,
      },
    });
  }

  let upserted = 0;
  if (ops.length > 0 && isDbConnected()) {
    const bulkRes = await JobModel.bulkWrite(ops, { ordered: false });
    upserted = (bulkRes?.upsertedCount || 0) + (bulkRes?.modifiedCount || 0);
  }

  let closed = 0;
  if (completeSnapshot && activeIds.length > 0 && isDbConnected()) {
    const closeRes = await JobModel.updateMany(
      {
        sourceId: adapter.id,
        status: 'active',
        externalId: { $nin: activeIds },
      },
      {
        $set: {
          status: 'closed',
          freshnessStatus: 'CLOSED',
          statusReason: 'Removed from live source feed',
          closureReason: 'Removed from live source feed',
          lastSourceResponse: 'missing_from_complete_snapshot',
          lastCheckedAt: now,
          lastVerifiedAt: now,
        },
      }
    );
    closed = closeRes?.modifiedCount || 0;
  }

  return {
    ok: true,
    id: adapter.id,
    name: adapter.name,
    count: deduped.length,
    fetchedCount: jobs.length,
    normalizedCount: normalized.length,
    totalAvailable,
    upserted,
    mergedDuplicates,
    closed,
  };
}

/**
 * Refreshes the persistent MongoDB DiscoveredJob catalog from all live public adapters.
 * - Normalizes & deduplicates conservatively (preferring official ATS URLs).
 * - Immediately marks deadline-passed jobs as `expired` / `CLOSED`.
 * - Marks vanished jobs as `closed` ONLY on a successful completeSnapshot.
 * - NEVER marks jobs closed when a source fails, times out, or returns 403/429.
 */
export async function refreshJobCatalog({
  JobModel = DiscoveredJob,
  RunModel = DiscoveryRun,
  adapters = SOURCE_ADAPTERS,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!isDbConnected()) {
    return { ok: false, reason: 'db_unavailable', sources: [], upserted: 0, expired: 0, closed: 0, mergedDuplicates: 0 };
  }

  const now = new Date();
  const settled = await Promise.allSettled(
    adapters.map((adapter) => syncSingleSourceCatalog(adapter, { JobModel, fetchImpl, now }))
  );

  const sources = [];
  let upserted = 0;
  let closed = 0;
  let mergedDuplicates = 0;

  for (let i = 0; i < adapters.length; i += 1) {
    const adapter = adapters[i];
    const outcome = settled[i];
    const runId = `run_${adapter.id}_${now.getTime()}_${crypto.randomBytes(2).toString('hex')}`;

    if (outcome.status !== 'fulfilled' || outcome.value?.ok === false) {
      const errorMsg = outcome.status === 'rejected'
        ? outcome.reason?.message || 'Unavailable'
        : outcome.value?.error || 'Unavailable';
      sources.push({
        id: adapter.id,
        name: adapter.name,
        ok: false,
        count: 0,
        totalAvailable: 0,
        error: errorMsg,
      });
      await updateSourceHealth(adapter.id, { ok: false, error: errorMsg, now }).catch(() => {});
      if (typeof RunModel?.create === 'function') {
        await RunModel.create({
          runId,
          sourceId: adapter.id,
          status: 'FAILED',
          startedAt: now,
          completedAt: new Date(),
          durationMs: Math.max(0, Date.now() - now.getTime()),
          error: String(errorMsg).slice(0, 500),
        }).catch(() => {});
      }
      continue;
    }

    const val = outcome.value;
    sources.push({
      id: adapter.id,
      name: adapter.name,
      ok: true,
      count: val.count,
      totalAvailable: val.totalAvailable,
      mergedDuplicates: val.mergedDuplicates,
    });
    upserted += val.upserted || 0;
    closed += val.closed || 0;
    mergedDuplicates += val.mergedDuplicates || 0;

    await updateSourceHealth(adapter.id, {
      ok: true,
      discoveredCount: val.upserted || 0,
      now,
    }).catch(() => {});
    if (typeof RunModel?.create === 'function') {
      await RunModel.create({
        runId,
        sourceId: adapter.id,
        status: 'COMPLETED',
        startedAt: now,
        completedAt: new Date(),
        durationMs: Math.max(0, Date.now() - now.getTime()),
        fetchedCount: val.fetchedCount || 0,
        normalizedCount: val.normalizedCount || 0,
        upsertedCount: val.upserted || 0,
        mergedDuplicates: val.mergedDuplicates || 0,
        closedCount: val.closed || 0,
      }).catch(() => {});
    }
  }

  // Expire any active jobs whose verified deadline has now passed.
  const expireRes = await JobModel.updateMany(
    {
      status: 'active',
      closesAt: { $ne: null, $lte: now },
    },
    {
      $set: {
        status: 'expired',
        freshnessStatus: 'CLOSED',
        statusReason: 'Verified deadline passed',
        closureReason: 'Verified deadline passed',
        lastSourceResponse: 'deadline_passed',
        lastCheckedAt: now,
        lastVerifiedAt: now,
      },
    }
  );
  const expired = expireRes?.modifiedCount || 0;

  return {
    ok: true,
    checkedAt: now.toISOString(),
    sources,
    upserted,
    expired,
    closed,
    mergedDuplicates,
  };
}

/**
 * Checks a single job URL conservatively using classifyFreshnessOutcome.
 * - 404 / 410 or explicit closure copy -> 'closed' / 'CLOSED'
 * - 403 / 429 / 5xx / timeout / CAPTCHA / login -> 'needs_recheck' / 'UNVERIFIED'
 * - 200 with no closure copy -> 'active' / 'ACTIVE'
 */
export async function checkSingleJobAvailability(rawUrl, { fetchImpl = globalThis.fetch } = {}) {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (!safeUrl) {
    return {
      url: String(rawUrl || ''),
      status: 'closed',
      freshnessStatus: 'CLOSED',
      reason: 'Invalid URL',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AVAILABILITY_TIMEOUT_MS);
  try {
    const res = await fetchImpl(safeUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
        'User-Agent': 'AutofyAvailabilityCheck/1.0',
      },
      signal: controller.signal,
    });

    let bodyText = '';
    const ct = String(res.headers?.get?.('content-type') || '').toLowerCase();
    if (res.status < 400 && ct.includes('text/html') && typeof res.text === 'function') {
      bodyText = (await res.text()).slice(0, 20000);
    }

    const classified = classifyFreshnessOutcome({
      httpStatus: res.status,
      bodyText,
      networkError: false,
    });
    return {
      url: safeUrl,
      status: classified.status,
      freshnessStatus: classified.freshnessStatus,
      reason: classified.closureReason || (classified.status === 'needs_recheck' ? `HTTP ${res.status} (temporary/gated)` : ''),
      lastSourceResponse: classified.lastSourceResponse,
    };
  } catch (error) {
    const classified = classifyFreshnessOutcome({ networkError: true });
    return {
      url: safeUrl,
      status: classified.status,
      freshnessStatus: classified.freshnessStatus,
      reason: error?.name === 'AbortError' ? 'Timeout' : 'Network error',
      lastSourceResponse: classified.lastSourceResponse,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkUrlsAvailability(urls = [], { fetchImpl = globalThis.fetch, JobModel = DiscoveredJob } = {}) {
  const uniqueUrls = Array.from(new Set((Array.isArray(urls) ? urls : []).slice(0, 20)));
  const settled = await Promise.all(
    uniqueUrls.map((url) => checkSingleJobAvailability(url, { fetchImpl }))
  );

  // Sync confirmed closures and unverified checks back into DiscoveredJob when connected.
  if (isDbConnected()) {
    const now = new Date();
    for (const item of settled) {
      if (item.status === 'closed') {
        await JobModel.updateMany(
          { applyUrl: item.url, status: 'active' },
          {
            $set: {
              status: 'closed',
              freshnessStatus: 'CLOSED',
              statusReason: item.reason,
              closureReason: item.reason,
              lastSourceResponse: item.lastSourceResponse || 'closed',
              lastCheckedAt: now,
              lastVerifiedAt: now,
            },
            $inc: { verificationAttempts: 1 },
          }
        );
      } else if (item.status === 'needs_recheck') {
        await JobModel.updateMany(
          { applyUrl: item.url, status: 'active' },
          {
            $set: {
              status: 'needs_recheck',
              freshnessStatus: 'UNVERIFIED',
              statusReason: item.reason,
              lastSourceResponse: item.lastSourceResponse || 'needs_recheck',
              lastCheckedAt: now,
            },
            $inc: { verificationAttempts: 1 },
          }
        );
      } else if (item.status === 'active') {
        await JobModel.updateMany(
          { applyUrl: item.url },
          {
            $set: {
              freshnessStatus: 'ACTIVE',
              lastSourceResponse: item.lastSourceResponse || 'http_200',
              lastCheckedAt: now,
              lastVerifiedAt: now,
            },
            $inc: { verificationAttempts: 1 },
          }
        );
      }
    }
  }

  return settled;
}

export function triggerRefreshInBackground() {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = refreshJobCatalog()
    .catch((err) => {
      console.warn('[jobs] Background catalog refresh failed:', err?.message || err);
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

export function startJobRefreshScheduler() {
  if (refreshTimer || process.env.NODE_ENV === 'test') return;
  // Delay initial warm-up briefly so HTTP server starts immediately.
  const warmup = setTimeout(() => {
    triggerRefreshInBackground();
  }, 5000);
  if (typeof warmup.unref === 'function') warmup.unref();

  refreshTimer = setInterval(() => {
    triggerRefreshInBackground();
  }, REFRESH_INTERVAL_MS);
  if (typeof refreshTimer.unref === 'function') refreshTimer.unref();
}

export function stopJobRefreshScheduler() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

const ALLOWED_BROWSER_PORTAL_IDS = new Set([
  'unstop',
  'internshala',
  'naukri',
  'indeed',
  'apna',
  'linkedin',
]);

const PORTAL_DISPLAY_NAMES = {
  unstop: 'Unstop',
  internshala: 'Internshala',
  naukri: 'Naukri.com',
  indeed: 'Indeed',
  apna: 'Apna',
  linkedin: 'LinkedIn Jobs',
};

/**
 * Saves genuine jobs discovered by the user-controlled Browser Discovery Agent into
 * the existing DiscoveredJob MongoDB catalog, deduplicating against all API and browser sources.
 */
export async function ingestBrowserDiscoveredJobs(
  rawJobs = [],
  { JobModel = DiscoveredJob } = {}
) {
  if (!isDbConnected()) {
    return { ok: false, reason: 'db_unavailable', saved: 0, skipped: 0 };
  }

  const now = new Date();
  const normalizedBatch = [];

  for (const item of Array.isArray(rawJobs) ? rawJobs.slice(0, 100) : []) {
    const sourceId = String(item?.sourceId || '').toLowerCase().trim();
    if (!ALLOWED_BROWSER_PORTAL_IDS.has(sourceId)) continue;
    const norm = normalizeDiscoveredJob(
      {
        ...item,
        sourceId,
        sourceName: PORTAL_DISPLAY_NAMES[sourceId] || sourceId,
        isOfficialAts: false,
      },
      { now }
    );
    if (!norm || norm.freshnessStatus === 'CLOSED') continue;
    norm.statusReason = 'Discovered via user-authorized Browser Agent';
    normalizedBatch.push(norm);
  }

  const { jobs: deduped, mergedDuplicates } = deduplicateJobBatch(normalizedBatch, now);
  const ops = deduped.map((job) => {
    const { firstSeenAt, ...mutableFields } = job;
    return {
      updateOne: {
        filter: { sourceId: job.sourceId, externalId: job.externalId },
        update: {
          $set: mutableFields,
          $setOnInsert: { firstSeenAt: firstSeenAt || now },
        },
        upsert: true,
      },
    };
  });

  if (ops.length === 0) {
    return {
      ok: true,
      saved: 0,
      received: 0,
      mergedDuplicates: 0,
      skipped: Array.isArray(rawJobs) ? rawJobs.length : 0,
    };
  }

  const bulkRes = await JobModel.bulkWrite(ops, { ordered: false });
  const saved = (bulkRes?.upsertedCount || 0) + (bulkRes?.modifiedCount || 0);
  return {
    ok: true,
    saved,
    received: ops.length,
    mergedDuplicates,
    skipped: Math.max(0, (Array.isArray(rawJobs) ? rawJobs.length : 0) - ops.length),
  };
}
