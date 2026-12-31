import mongoose from 'mongoose';
import { Company } from '../../models/Company.js';
import { DiscoveredJob } from '../../models/DiscoveredJob.js';
import { DiscoveryRun } from '../../models/DiscoveryRun.js';
import { DiscoveryTask } from '../../models/DiscoveryTask.js';
import { JobSource } from '../../models/JobSource.js';

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000; // 6 daily discovery cycles
const SIX_HOURS_MS = FOUR_HOURS_MS;
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

/**
 * Authoritative seed registry covering every integrated API, RSS feed, ATS connector,
 * credential-gated provider, and restricted/browser-discovery platform with honest statuses.
 */
export const DEFAULT_SOURCE_SEEDS = Object.freeze([
  {
    sourceId: 'greenhouse',
    name: 'Greenhouse ATS',
    provider: 'greenhouse',
    sourceType: 'ATS',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL', 'India', 'United States', 'Europe'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Direct official Greenhouse board API across verified companies plus registered Company entries.',
  },
  {
    sourceId: 'lever',
    name: 'Lever ATS',
    provider: 'lever',
    sourceType: 'ATS',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL', 'United States', 'Europe'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Direct official Lever postings API across verified companies plus registered Company entries.',
  },
  {
    sourceId: 'ashby',
    name: 'Ashby ATS',
    provider: 'ashby',
    sourceType: 'ATS',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL', 'United States', 'Europe', 'India'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Direct official Ashby job-board API across verified companies plus registered Company entries.',
  },
  {
    sourceId: 'smartrecruiters',
    name: 'SmartRecruiters ATS',
    provider: 'smartrecruiters',
    sourceType: 'ATS',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['India', 'GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Direct official SmartRecruiters postings API (paginated).',
  },
  {
    sourceId: 'workday',
    name: 'Workday ATS',
    provider: 'workday',
    sourceType: 'ATS',
    accessMethod: 'public_cxs_api',
    status: 'ACTIVE',
    supportedCountries: ['India', 'GLOBAL'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    rateLimit: { requestsPerMinute: 6, minDelayMs: 1000 },
    enabled: true,
    note: 'Workday CXS public endpoint for verified non-rate-limited tenants (Salesforce India); other tenants isolated when HTTP 429 occurs.',
  },
  {
    sourceId: 'workable',
    name: 'Workable ATS',
    provider: 'workable',
    sourceType: 'ATS',
    accessMethod: 'public_widget_api',
    status: 'NEEDS_CONFIGURATION',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Reusable Workable widget API connector ready; register verified company slugs to ingest.',
  },
  {
    sourceId: 'icims',
    name: 'iCIMS ATS',
    provider: 'icims',
    sourceType: 'ATS',
    accessMethod: 'none',
    status: 'NEEDS_CONFIGURATION',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'No uniform public unauthenticated JSON API across iCIMS tenants; open directly in Chrome to autofill.',
  },
  {
    sourceId: 'amazon',
    name: 'Amazon Jobs',
    provider: 'amazon',
    sourceType: 'CAREER_PAGE',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['India', 'GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Official Amazon Jobs public JSON search endpoint.',
  },
  {
    sourceId: 'ibm',
    name: 'IBM Careers',
    provider: 'ibm',
    sourceType: 'CAREER_PAGE',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['India'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Official IBM Careers public search API v2 (paginated).',
  },
  {
    sourceId: 'oracle',
    name: 'Oracle Careers',
    provider: 'oracle',
    sourceType: 'CAREER_PAGE',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['India'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Official Oracle Cloud HCM recruiting REST API with real PostingEndDate deadlines.',
  },
  {
    sourceId: 'remotive',
    name: 'Remotive',
    provider: 'remotive',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Public Remotive remote jobs API.',
  },
  {
    sourceId: 'arbeitnow',
    name: 'Arbeitnow',
    provider: 'arbeitnow',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['Europe', 'Germany', 'GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Public Arbeitnow job board API.',
  },
  {
    sourceId: 'jobicy',
    name: 'Jobicy',
    provider: 'jobicy',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Public Jobicy remote jobs feed.',
  },
  {
    sourceId: 'himalayas',
    name: 'Himalayas',
    provider: 'himalayas',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Public Himalayas remote jobs API with verified expiry dates.',
  },
  {
    sourceId: 'remoteok',
    name: 'RemoteOK',
    provider: 'remoteok',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Public RemoteOK JSON API.',
  },
  {
    sourceId: 'workingnomads',
    name: 'Working Nomads',
    provider: 'workingnomads',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Public Working Nomads remote jobs JSON API.',
  },
  {
    sourceId: 'weworkremotely',
    name: 'We Work Remotely',
    provider: 'weworkremotely',
    sourceType: 'RSS_FEED',
    accessMethod: 'public_rss',
    status: 'ACTIVE',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Official We Work Remotely public RSS feed.',
  },
  {
    sourceId: 'themuse',
    name: 'The Muse',
    provider: 'themuse',
    sourceType: 'JOB_API',
    accessMethod: 'public_api',
    status: 'PAUSED',
    supportedCountries: ['United States', 'GLOBAL'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'Intermittently returns HTTP 403/HTML WAF challenge from cloud server IPs; isolated honestly without bypassing.',
  },
  {
    sourceId: 'adzuna_india',
    name: 'Adzuna India',
    provider: 'adzuna',
    sourceType: 'JOB_API',
    accessMethod: 'api_key',
    status: 'NEEDS_CONFIGURATION',
    supportedCountries: ['India'],
    refreshIntervalMs: SIX_HOURS_MS,
    enabled: true,
    note: 'Requires ADZUNA_APP_ID and ADZUNA_APP_KEY environment credentials.',
  },
  {
    sourceId: 'microsoft',
    name: 'Microsoft Careers',
    provider: 'microsoft',
    sourceType: 'CAREER_PAGE',
    accessMethod: 'public_api',
    status: 'PAUSED',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'Official PCSX endpoint returned HTTP 429 rate-limit during live probe.',
  },
  {
    sourceId: 'workday_rate_limited',
    name: 'Rate-Limited Workday Tenants',
    provider: 'workday',
    sourceType: 'ATS',
    accessMethod: 'public_cxs_api',
    status: 'PAUSED',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'NVIDIA/Adobe/Intel/Cisco/Mastercard/Accenture/Dell/PayPal returned HTTP 429 to unauthenticated server requests.',
  },
  {
    sourceId: 'linkedin',
    name: 'LinkedIn Jobs',
    provider: 'linkedin',
    sourceType: 'BROWSER_DISCOVERY',
    accessMethod: 'user_authorized_browser',
    status: 'RESTRICTED',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'Closed member-only API; available only via user-authorized Browser Discovery in Chrome.',
  },
  {
    sourceId: 'naukri',
    name: 'Naukri.com',
    provider: 'naukri',
    sourceType: 'BROWSER_DISCOVERY',
    accessMethod: 'user_authorized_browser',
    status: 'RESTRICTED',
    supportedCountries: ['India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'No public unauthenticated API; available via user-authorized Browser Discovery in Chrome.',
  },
  {
    sourceId: 'indeed',
    name: 'Indeed',
    provider: 'indeed',
    sourceType: 'BROWSER_DISCOVERY',
    accessMethod: 'user_authorized_browser',
    status: 'RESTRICTED',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'Legacy Publisher XML API deprecated; available via user-authorized Browser Discovery in Chrome.',
  },
  {
    sourceId: 'unstop',
    name: 'Unstop',
    provider: 'unstop',
    sourceType: 'BROWSER_DISCOVERY',
    accessMethod: 'user_authorized_browser',
    status: 'RESTRICTED',
    supportedCountries: ['India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'Server API probe blocked with HTTP 403 WAF; available via user-authorized Browser Discovery in Chrome.',
  },
  {
    sourceId: 'apna',
    name: 'Apna',
    provider: 'apna',
    sourceType: 'BROWSER_DISCOVERY',
    accessMethod: 'user_authorized_browser',
    status: 'RESTRICTED',
    supportedCountries: ['India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'No public unauthenticated feed API; available via user-authorized Browser Discovery in Chrome.',
  },
  {
    sourceId: 'internshala',
    name: 'Internshala',
    provider: 'internshala',
    sourceType: 'BROWSER_DISCOVERY',
    accessMethod: 'user_authorized_browser',
    status: 'RESTRICTED',
    supportedCountries: ['India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: true,
    note: 'Requires partner approval or user sign-in; available via user-authorized Browser Discovery in Chrome.',
  },
  {
    sourceId: 'foundit',
    name: 'Foundit',
    provider: 'foundit',
    sourceType: 'JOB_PLATFORM',
    accessMethod: 'partner_required',
    status: 'RESTRICTED',
    supportedCountries: ['India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'No public unauthenticated job discovery API.',
  },
  {
    sourceId: 'wellfound',
    name: 'Wellfound',
    provider: 'wellfound',
    sourceType: 'JOB_PLATFORM',
    accessMethod: 'partner_required',
    status: 'RESTRICTED',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'No public unauthenticated job discovery API.',
  },
  {
    sourceId: 'glassdoor',
    name: 'Glassdoor',
    provider: 'glassdoor',
    sourceType: 'JOB_PLATFORM',
    accessMethod: 'partner_required',
    status: 'RESTRICTED',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'Requires approved partner access; not scraped.',
  },
  {
    sourceId: 'fiverr',
    name: 'Fiverr',
    provider: 'fiverr',
    sourceType: 'JOB_PLATFORM',
    accessMethod: 'unsupported',
    status: 'RESTRICTED',
    supportedCountries: ['GLOBAL'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'Freelance gig marketplace rather than a job application board.',
  },
  {
    sourceId: 'other_enterprise',
    name: 'Google / Deloitte / TCS / Infosys / Wipro / Capgemini',
    provider: 'enterprise_proprietary',
    sourceType: 'CAREER_PAGE',
    accessMethod: 'unsupported',
    status: 'NEEDS_CONFIGURATION',
    supportedCountries: ['GLOBAL', 'India'],
    refreshIntervalMs: TWELVE_HOURS_MS,
    enabled: false,
    note: 'Proprietary career portals without open unauthenticated JSON feeds.',
  },
]);

function isDbConnected(model, defaultModel) {
  if (mongoose.connection.readyState !== 1) return false;
  if (model && defaultModel && model === defaultModel) {
    return Boolean(mongoose.connection.db);
  }
  return true;
}

/**
 * Seeds missing JobSource registry records idempotently without clobbering runtime
 * health metrics, checkpoints, or user-adjusted flags.
 */
export async function seedJobSources({ JobSourceModel = JobSource } = {}) {
  if (!isDbConnected(JobSourceModel, JobSource) || typeof JobSourceModel?.bulkWrite !== 'function') {
    return { ok: false, reason: 'db_unavailable', seeded: 0 };
  }

  const hasAdzunaCreds = Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
  const ops = DEFAULT_SOURCE_SEEDS.map((seed) => {
    const effectiveStatus =
      seed.sourceId === 'adzuna_india' && hasAdzunaCreds ? 'ACTIVE' : seed.status;
    return {
      updateOne: {
        filter: { sourceId: seed.sourceId },
        update: {
          $setOnInsert: {
            sourceId: seed.sourceId,
            name: seed.name,
            provider: seed.provider,
            sourceType: seed.sourceType,
            accessMethod: seed.accessMethod,
            status: effectiveStatus,
            supportedCountries: seed.supportedCountries,
            rateLimit: seed.rateLimit || { requestsPerMinute: 20, minDelayMs: 250 },
            refreshIntervalMs: seed.refreshIntervalMs,
            enabled: seed.enabled,
            note: seed.note,
          },
        },
        upsert: true,
      },
    };
  });

  const res = await JobSourceModel.bulkWrite(ops, { ordered: false });
  return {
    ok: true,
    seeded: res?.upsertedCount || 0,
    totalSeeds: DEFAULT_SOURCE_SEEDS.length,
  };
}

export async function listJobSources({ JobSourceModel = JobSource } = {}) {
  if (!isDbConnected(JobSourceModel, JobSource) || typeof JobSourceModel?.find !== 'function') {
    return DEFAULT_SOURCE_SEEDS.map((s) => ({ ...s, fromFallbackSeed: true }));
  }

  const docs = await JobSourceModel.find({}).sort({ sourceType: 1, name: 1 }).lean();
  if (!Array.isArray(docs) || docs.length === 0) {
    return DEFAULT_SOURCE_SEEDS.map((s) => ({ ...s, fromFallbackSeed: true }));
  }
  return docs;
}

export async function updateSourceHealth(
  sourceId,
  {
    ok,
    discoveredCount = 0,
    error = '',
    checkpoint = undefined,
    statusOverride = '',
    now = new Date(),
  } = {},
  { JobSourceModel = JobSource } = {}
) {
  if (!sourceId || !isDbConnected(JobSourceModel, JobSource) || typeof JobSourceModel?.updateOne !== 'function') {
    return { ok: false };
  }

  const setFields = {
    lastAttemptedSync: now,
  };
  if (checkpoint !== undefined) {
    setFields.checkpoint = checkpoint;
  }

  const update = { $set: setFields };
  if (ok) {
    setFields.lastSuccessfulSync = now;
    setFields.lastError = '';
    setFields.failureCount = 0;
    setFields.status = statusOverride || 'ACTIVE';
    if (discoveredCount > 0) {
      update.$inc = { totalJobsDiscovered: discoveredCount };
    }
  } else {
    setFields.lastError = String(error || 'Source sync failed').slice(0, 400);
    if (statusOverride) {
      setFields.status = statusOverride;
    } else if (/429|rate[- ]?limit/i.test(setFields.lastError)) {
      setFields.status = 'PAUSED';
    } else if (/403|blocked|waf|captcha/i.test(setFields.lastError)) {
      setFields.status = 'RESTRICTED';
    } else if (/credential|api[- ]?key|not configured/i.test(setFields.lastError)) {
      setFields.status = 'NEEDS_CONFIGURATION';
    } else {
      setFields.status = 'FAILED';
    }
    update.$inc = { failureCount: 1 };
  }

  await JobSourceModel.updateOne({ sourceId }, update);
  return { ok: true, status: setFields.status };
}

/**
 * Computes internal observability metrics for diagnostics endpoints (never exposed
 * verbatim in end-user feed cards).
 */
export async function getRegistryObservability({
  JobSourceModel = JobSource,
  CompanyModel = Company,
  JobModel = DiscoveredJob,
  RunModel = DiscoveryRun,
  TaskModel = DiscoveryTask,
} = {}) {
  const sources = await listJobSources({ JobSourceModel });
  const byStatus = {};
  const byType = {};
  for (const s of sources) {
    byStatus[s.status] = (byStatus[s.status] || 0) + 1;
    byType[s.sourceType] = (byType[s.sourceType] || 0) + 1;
  }

  if (!isDbConnected(JobModel, DiscoveredJob)) {
    return {
      ok: true,
      dbConnected: false,
      sourcesCount: sources.length,
      sourcesByStatus: byStatus,
      sourcesByType: byType,
      jobs: { active: 0, unverified: 0, closed: 0, total: 0 },
      companiesCount: 0,
      pendingTasks: 0,
      recentRuns: [],
      sources,
    };
  }

  const [
    activeJobs,
    unverifiedJobs,
    closedJobs,
    companiesCount,
    pendingTasks,
    recentRuns,
  ] = await Promise.all([
    JobModel.countDocuments({ status: 'active' }),
    JobModel.countDocuments({ freshnessStatus: 'UNVERIFIED' }),
    JobModel.countDocuments({ freshnessStatus: 'CLOSED' }),
    CompanyModel.countDocuments({ enabled: true }),
    TaskModel.countDocuments({ status: { $in: ['PENDING', 'RETRY_SCHEDULED', 'RUNNING'] } }),
    RunModel.find({}).sort({ createdAt: -1 }).limit(15).lean(),
  ]);

  return {
    ok: true,
    dbConnected: true,
    sourcesCount: sources.length,
    sourcesByStatus: byStatus,
    sourcesByType: byType,
    jobs: {
      active: activeJobs,
      unverified: unverifiedJobs,
      closed: closedJobs,
      total: activeJobs + unverifiedJobs + closedJobs,
    },
    companiesCount,
    pendingTasks,
    recentRuns,
    sources,
  };
}
