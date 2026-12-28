import {
  checkUrlsAvailability,
  ingestBrowserDiscoveredJobs,
  refreshJobCatalog,
} from '../services/jobCatalogService.js';
import { discoverJobsForUser } from '../services/jobDiscoveryService.js';
import { SOURCE_REGISTRY } from '../services/jobSources/index.js';

export async function handleDiscoverJobs(req, res, next) {
  try {
    const result = await discoverJobsForUser({
      userId: req.auth.userId,
      query: String(req.query?.q || '').trim().slice(0, 120),
      location: String(req.query?.location || '').trim().slice(0, 80),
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
