import { discoverJobsForUser } from '../services/jobDiscoveryService.js';

export async function handleDiscoverJobs(req, res, next) {
  try {
    const result = await discoverJobsForUser({
      userId: req.auth.userId,
      query: String(req.query?.q || '').trim().slice(0, 120),
      location: String(req.query?.location || '').trim().slice(0, 80),
      limit: Number(req.query?.limit) || 20,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}
