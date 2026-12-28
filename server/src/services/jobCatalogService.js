import mongoose from 'mongoose';
import { DiscoveredJob } from '../models/DiscoveredJob.js';
import { SOURCE_ADAPTERS } from './jobSources/index.js';
import { sanitizeHttpUrl } from './jobSources/sourceHelpers.js';

const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours — polite on public APIs & free Render
const AVAILABILITY_TIMEOUT_MS = 6000;

const CLOSED_BODY_PATTERN =
  /\b(this\s+job\s+(?:is\s+no\s+longer\s+available|has\s+(?:expired|been\s+closed|closed|been\s+filled))|position\s+(?:has\s+been\s+filled|is\s+closed)|no\s+longer\s+accepting\s+applications|vacancy\s+(?:is\s+closed|has\s+expired)|job\s+not\s+found|404\s*[-–—]\s*page\s+not\s+found)\b/i;

const UNCERTAIN_BODY_PATTERN =
  /\b(verify\s+you\s+are\s+human|captcha|checking\s+your\s+browser|access\s+denied|sign\s+in\s+to\s+continue)\b/i;

let refreshTimer = null;
let refreshInFlight = null;

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Refreshes the persistent MongoDB DiscoveredJob catalog from all live public adapters.
 * - Upserts active jobs (preferring official ATS URLs over aggregators when deduplicating).
 * - Immediately marks deadline-passed jobs as `expired`.
 * - Marks jobs from a *successfully refreshed complete source* that vanished as `closed`.
 * - NEVER marks jobs closed when a source fails, times out, or returns 403/429.
 */
export async function refreshJobCatalog({
  JobModel = DiscoveredJob,
  adapters = SOURCE_ADAPTERS,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!isDbConnected()) {
    return { ok: false, reason: 'db_unavailable', sources: [], upserted: 0, expired: 0, closed: 0 };
  }

  const now = new Date();
  const settled = await Promise.allSettled(
    adapters.map((adapter) => adapter.fetch({ fetchImpl }))
  );

  const sources = [];
  let upserted = 0;
  let closed = 0;

  for (let i = 0; i < adapters.length; i += 1) {
    const adapter = adapters[i];
    const outcome = settled[i];

    if (outcome.status !== 'fulfilled') {
      sources.push({
        id: adapter.id,
        name: adapter.name,
        ok: false,
        count: 0,
        totalAvailable: 0,
        error: outcome.reason?.message || 'Unavailable',
      });
      continue;
    }

    const { jobs = [], totalAvailable = jobs.length, completeSnapshot = false } = outcome.value || {};
    sources.push({
      id: adapter.id,
      name: adapter.name,
      ok: true,
      count: jobs.length,
      totalAvailable,
    });

    const activeIds = [];
    const ops = [];
    for (const job of jobs) {
      if (!job?.externalId || !job?.applyUrl) continue;
      const closesDate = job.closesAt ? new Date(job.closesAt) : null;
      const isAlreadyExpired = Boolean(
        closesDate && !Number.isNaN(closesDate.getTime()) && closesDate.getTime() <= now.getTime()
      );
      activeIds.push(job.externalId);
      ops.push({
        updateOne: {
          filter: { sourceId: adapter.id, externalId: job.externalId },
          update: {
            $set: {
              dedupeKey: job.dedupeKey,
              title: job.title,
              company: job.company,
              companyLogo: job.companyLogo || '',
              location: job.location || 'Unspecified',
              workMode: job.workMode || 'unknown',
              jobType: job.jobType || '',
              experienceLevel: job.experienceLevel || 'unknown',
              salary: job.salary || '',
              descriptionExcerpt: job.descriptionExcerpt || '',
              skills: Array.isArray(job.skills) ? job.skills.slice(0, 12) : [],
              sourceId: adapter.id,
              sourceName: adapter.name,
              isOfficialAts: Boolean(adapter.isOfficialAts),
              sourceUrl: job.sourceUrl || job.applyUrl,
              applyUrl: job.applyUrl,
              postedAt: job.postedAt ? new Date(job.postedAt) : null,
              closesAt: closesDate && !Number.isNaN(closesDate.getTime()) ? closesDate : null,
              status: isAlreadyExpired ? 'expired' : 'active',
              statusReason: isAlreadyExpired ? 'Verified deadline passed' : '',
              lastSeenAt: now,
              lastCheckedAt: now,
            },
          },
          upsert: true,
        },
      });
    }

    if (ops.length > 0) {
      const bulkRes = await JobModel.bulkWrite(ops, { ordered: false });
      upserted += (bulkRes?.upsertedCount || 0) + (bulkRes?.modifiedCount || 0);
    }

    // Only mark vanished jobs as closed when the source succeeded completely.
    if (completeSnapshot && activeIds.length > 0) {
      const closeRes = await JobModel.updateMany(
        {
          sourceId: adapter.id,
          status: 'active',
          externalId: { $nin: activeIds },
        },
        {
          $set: {
            status: 'closed',
            statusReason: 'Removed from live source feed',
            lastCheckedAt: now,
          },
        }
      );
      closed += closeRes?.modifiedCount || 0;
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
        statusReason: 'Verified deadline passed',
        lastCheckedAt: now,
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
  };
}

/**
 * Checks a single job URL conservatively.
 * - 404 / 410 or explicit closure copy -> 'closed'
 * - 403 / 429 / 5xx / timeout / CAPTCHA / login -> 'needs_recheck' (never falsely deletes!)
 * - 200 with no closure copy -> 'active'
 */
export async function checkSingleJobAvailability(rawUrl, { fetchImpl = globalThis.fetch } = {}) {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (!safeUrl) {
    return { url: String(rawUrl || ''), status: 'closed', reason: 'Invalid URL' };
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

    if (res.status === 404 || res.status === 410) {
      return { url: safeUrl, status: 'closed', reason: `HTTP ${res.status}` };
    }
    if (res.status === 401 || res.status === 403 || res.status === 429 || res.status >= 500) {
      return { url: safeUrl, status: 'needs_recheck', reason: `HTTP ${res.status} (temporary/gated)` };
    }

    const ct = String(res.headers?.get?.('content-type') || '').toLowerCase();
    if (ct.includes('text/html') && typeof res.text === 'function') {
      const html = (await res.text()).slice(0, 20000);
      if (UNCERTAIN_BODY_PATTERN.test(html)) {
        return { url: safeUrl, status: 'needs_recheck', reason: 'Login or verification wall' };
      }
      if (CLOSED_BODY_PATTERN.test(html)) {
        return { url: safeUrl, status: 'closed', reason: 'Listing reports closed/expired' };
      }
    }

    return { url: safeUrl, status: 'active', reason: '' };
  } catch (error) {
    return {
      url: safeUrl,
      status: 'needs_recheck',
      reason: error?.name === 'AbortError' ? 'Timeout' : 'Network error',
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

  // Sync confirmed closures back into DiscoveredJob when connected.
  if (isDbConnected()) {
    const now = new Date();
    for (const item of settled) {
      if (item.status === 'closed') {
        await JobModel.updateMany(
          { applyUrl: item.url, status: 'active' },
          { $set: { status: 'closed', statusReason: item.reason, lastCheckedAt: now } }
        );
      } else if (item.status === 'needs_recheck') {
        await JobModel.updateMany(
          { applyUrl: item.url, status: 'active' },
          { $set: { status: 'needs_recheck', statusReason: item.reason, lastCheckedAt: now } }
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
  const seenKeys = new Set();
  const ops = [];

  for (const item of Array.isArray(rawJobs) ? rawJobs.slice(0, 100) : []) {
    const sourceId = String(item?.sourceId || '').toLowerCase().trim();
    const title = String(item?.title || '').trim().slice(0, 240);
    const company = String(item?.company || '').trim().slice(0, 180);
    const applyUrl = sanitizeHttpUrl(item?.applyUrl || item?.url || '');
    if (!ALLOWED_BROWSER_PORTAL_IDS.has(sourceId) || !title || !company || !applyUrl) {
      continue;
    }

    const dedupeKey = `${company.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}::${title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`.slice(0, 300);
    const externalId = String(item.externalId || applyUrl).trim().slice(0, 260);
    const runKey = `${sourceId}:${externalId}`;
    if (seenKeys.has(runKey)) continue;
    seenKeys.add(runKey);

    const postedDate = item.postedAt ? new Date(item.postedAt) : null;
    const closesDate = item.closesAt ? new Date(item.closesAt) : null;
    const validPosted = postedDate && !Number.isNaN(postedDate.getTime()) ? postedDate : null;
    const validCloses = closesDate && !Number.isNaN(closesDate.getTime()) ? closesDate : null;

    if (validCloses && validCloses.getTime() <= now.getTime()) {
      continue;
    }

    ops.push({
      updateOne: {
        filter: { sourceId, externalId },
        update: {
          $set: {
            dedupeKey,
            title,
            company,
            companyLogo: sanitizeHttpUrl(item.companyLogo || ''),
            location: String(item.location || 'India').trim().slice(0, 200),
            workMode: ['remote', 'hybrid', 'onsite', 'unknown'].includes(item.workMode)
              ? item.workMode
              : 'unknown',
            jobType: String(item.jobType || '').trim().slice(0, 80),
            experienceLevel: ['intern', 'fresher', 'entry', 'mid', 'senior', 'unknown'].includes(item.experienceLevel)
              ? item.experienceLevel
              : 'unknown',
            salary: String(item.salary || '').trim().slice(0, 120),
            descriptionExcerpt: String(item.descriptionExcerpt || '').trim().slice(0, 400),
            skills: Array.isArray(item.skills) ? item.skills.map(String).slice(0, 12) : [],
            sourceId,
            sourceName: PORTAL_DISPLAY_NAMES[sourceId] || sourceId,
            isOfficialAts: false,
            sourceUrl: sanitizeHttpUrl(item.sourceUrl || applyUrl) || applyUrl,
            applyUrl,
            postedAt: validPosted,
            closesAt: validCloses,
            status: 'active',
            statusReason: 'Discovered via Browser Agent',
            lastSeenAt: now,
            lastCheckedAt: now,
          },
        },
        upsert: true,
      },
    });
  }

  if (ops.length === 0) {
    return { ok: true, saved: 0, skipped: Array.isArray(rawJobs) ? rawJobs.length : 0 };
  }

  const bulkRes = await JobModel.bulkWrite(ops, { ordered: false });
  const saved = (bulkRes?.upsertedCount || 0) + (bulkRes?.modifiedCount || 0);
  return {
    ok: true,
    saved,
    received: ops.length,
    skipped: Math.max(0, (Array.isArray(rawJobs) ? rawJobs.length : 0) - ops.length),
  };
}
