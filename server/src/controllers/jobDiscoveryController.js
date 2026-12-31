import crypto from 'node:crypto';
import { USER_JOB_ACTION_TYPES, UserJobAction } from '../models/UserJobAction.js';
import { discoverAndRegisterCompany } from '../services/discovery/careerDiscoveryService.js';
import { runDiscoveryWorkerTick } from '../services/discovery/discoveryScheduler.js';
import { getRegistryObservability } from '../services/discovery/sourceRegistryService.js';
import {
  checkUrlsAvailability,
  ingestBrowserDiscoveredJobs,
  refreshJobCatalog,
} from '../services/jobCatalogService.js';
import { discoverJobsForUser, getJobDetailById } from '../services/jobDiscoveryService.js';
import { SOURCE_REGISTRY } from '../services/jobSources/index.js';
import { sanitizeHttpUrl } from '../services/jobSources/sourceHelpers.js';

export function hasValidInternalKey(req) {
  const configuredKey = String(process.env.DISCOVERY_INTERNAL_KEY || '').trim();
  if (!configuredKey) return false;
  const provided = String(req.headers?.['x-internal-key'] || '').trim();
  if (!provided || provided.length !== configuredKey.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(configuredKey));
}

function isInternalAuthorized(req) {
  const configuredKey = String(process.env.DISCOVERY_INTERNAL_KEY || '').trim();
  const isProd = process.env.NODE_ENV === 'production';
  if (configuredKey) {
    return hasValidInternalKey(req);
  }
  return !isProd;
}

export async function handleDiscoverJobs(req, res, next) {
  try {
    const result = await discoverJobsForUser({
      userId: req.auth.userId,
      query: String(req.query?.q || '').trim().slice(0, 120),
      location: String(req.query?.location || '').trim().slice(0, 80),
      country: String(req.query?.country || '').trim().slice(0, 60),
      freshness: String(req.query?.freshness || 'any').trim().slice(0, 20),
      minMatchScore: Number(req.query?.minMatchScore) || 0,
      workMode: String(req.query?.workMode || '').trim().slice(0, 20),
      experienceLevel: String(req.query?.experienceLevel || '').trim().slice(0, 20),
      jobType: String(req.query?.jobType || '').trim().slice(0, 30),
      company: String(req.query?.company || '').trim().slice(0, 80),
      source: String(req.query?.source || '').trim().slice(0, 40),
      postedWithinDays: Number(req.query?.postedWithinDays) || 0,
      tab: String(req.query?.tab || 'for_you').trim().slice(0, 30),
      page: Number(req.query?.page) || 1,
      limit: Number(req.query?.limit) || 40,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleGetJobDetail(req, res, next) {
  try {
    const jobId = decodeURIComponent(String(req.params?.jobId || ''));
    const job = await getJobDetailById(jobId, { userId: req.auth.userId });
    res.status(200).json({ ok: true, job });
  } catch (error) {
    next(error);
  }
}

export function handleGetJobSources(_req, res) {
  res.status(200).json({ ok: true, sources: SOURCE_REGISTRY });
}

export async function handleRefreshJobCatalog(_req, res, next) {
  try {
    const result = await refreshJobCatalog();
    res.status(result.ok ? 200 : 503).json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleCheckJobAvailability(req, res, next) {
  try {
    const rawUrls = Array.isArray(req.body?.urls) ? req.body.urls : [];
    const results = await checkUrlsAvailability(rawUrls);
    res.status(200).json({ ok: true, results });
  } catch (error) {
    next(error);
  }
}

export async function handleIngestBrowserJobs(req, res, next) {
  try {
    const rawJobs = Array.isArray(req.body?.jobs) ? req.body.jobs : [];
    const result = await ingestBrowserDiscoveredJobs(rawJobs);
    res.status(result.ok ? 200 : 503).json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleListJobActions(req, res, next) {
  try {
    const actionFilter = String(req.query?.action || '').trim().toLowerCase();
    const filter = { userId: req.auth.userId };
    if (actionFilter && USER_JOB_ACTION_TYPES.includes(actionFilter)) {
      filter.action = actionFilter;
    }
    const actions = await UserJobAction.find(filter)
      .sort({ updatedAt: -1 })
      .limit(200)
      .lean();
    res.status(200).json({ ok: true, actions });
  } catch (error) {
    next(error);
  }
}

export async function handleSaveJobAction(req, res, next) {
  try {
    const jobId = String(req.body?.jobId || '').trim().slice(0, 320);
    const action = String(req.body?.action || '').trim().toLowerCase();
    const canonicalUrl = sanitizeHttpUrl(req.body?.canonicalUrl || '');
    const metadata =
      req.body?.metadata && typeof req.body.metadata === 'object'
        ? req.body.metadata
        : null;

    if (!jobId || !USER_JOB_ACTION_TYPES.includes(action)) {
      return res.status(400).json({
        ok: false,
        error: 'Valid jobId and action (saved|hidden|applied|opened) are required.',
      });
    }

    const doc = await UserJobAction.findOneAndUpdate(
      { userId: req.auth.userId, jobId, action },
      {
        $set: {
          canonicalUrl,
          metadata,
        },
      },
      { upsert: true, new: true }
    ).lean();

    res.status(200).json({ ok: true, action: doc });
  } catch (error) {
    next(error);
  }
}

export async function handleRemoveJobAction(req, res, next) {
  try {
    const jobId = decodeURIComponent(String(req.params?.jobId || '')).trim().slice(0, 320);
    const action = String(req.params?.action || '').trim().toLowerCase();
    if (!jobId || !USER_JOB_ACTION_TYPES.includes(action)) {
      return res.status(400).json({ ok: false, error: 'Valid jobId and action are required.' });
    }
    const del = await UserJobAction.deleteOne({
      userId: req.auth.userId,
      jobId,
      action,
    });
    res.status(200).json({ ok: true, deleted: del?.deletedCount || 0 });
  } catch (error) {
    next(error);
  }
}

export async function handleRegisterCompany(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim().slice(0, 180);
    const careerPageUrl = String(req.body?.careerPageUrl || req.body?.url || '').trim().slice(0, 800);
    const country = String(req.body?.country || 'GLOBAL').trim().slice(0, 80);
    const result = await discoverAndRegisterCompany({ name, careerPageUrl, country });
    res.status(result.ok ? 200 : 400).json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleGetDiscoveryDiagnostics(req, res, next) {
  try {
    if (!isInternalAuthorized(req)) {
      return res.status(403).json({ ok: false, error: 'Internal diagnostics access required.' });
    }
    const diagnostics = await getRegistryObservability();
    res.status(200).json(diagnostics);
  } catch (error) {
    next(error);
  }
}

export async function handleRunSchedulerTick(req, res, next) {
  try {
    if (!isInternalAuthorized(req)) {
      return res.status(403).json({ ok: false, error: 'Internal scheduler authorization required.' });
    }
    const result = await runDiscoveryWorkerTick({
      maxTasks: Number(req.body?.maxTasks) || 6,
      concurrency: Number(req.body?.concurrency) || 2,
    });
    res.status(result.ok ? 200 : 503).json(result);
  } catch (error) {
    next(error);
  }
}
