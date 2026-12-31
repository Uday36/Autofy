import { Router } from 'express';
import {
  handleCheckJobAvailability,
  handleDiscoverJobs,
  handleGetDiscoveryDiagnostics,
  handleGetJobDetail,
  handleGetJobSources,
  handleIngestBrowserJobs,
  handleListJobActions,
  handleRefreshJobCatalog,
  handleRegisterCompany,
  handleRemoveJobAction,
  handleRunSchedulerTick,
  handleSaveJobAction,
  hasValidInternalKey,
} from '../controllers/jobDiscoveryController.js';
import { requireAuth } from '../middleware/auth.js';
import { jobDiscoveryLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Allows an authenticated external 4-hour cron job (6 daily discovery cycles) to wake
// Render and run due MongoDB tasks using DISCOVERY_INTERNAL_KEY (`x-internal-key`),
// while still enforcing JWT auth for requests without a valid internal key.
function requireSchedulerOrUserAuth(req, res, next) {
  if (hasValidInternalKey(req)) {
    return next();
  }
  return requireAuth(req, res, next);
}

router.post('/scheduler/tick', jobDiscoveryLimiter, requireSchedulerOrUserAuth, handleRunSchedulerTick);

router.use(requireAuth);

// Static discovery, action & internal routes MUST be registered before /:jobId.
router.get('/discover', jobDiscoveryLimiter, handleDiscoverJobs);
router.get('/sources', handleGetJobSources);
router.get('/discovery/diagnostics', handleGetDiscoveryDiagnostics);
router.get('/actions', handleListJobActions);
router.post('/actions', jobDiscoveryLimiter, handleSaveJobAction);
router.delete('/actions/:jobId/:action', jobDiscoveryLimiter, handleRemoveJobAction);
router.post('/companies/register', jobDiscoveryLimiter, handleRegisterCompany);
router.post('/refresh', jobDiscoveryLimiter, handleRefreshJobCatalog);
router.post('/check-availability', jobDiscoveryLimiter, handleCheckJobAvailability);
router.post('/browser-ingest', jobDiscoveryLimiter, handleIngestBrowserJobs);
router.get('/:jobId', jobDiscoveryLimiter, handleGetJobDetail);

export default router;
