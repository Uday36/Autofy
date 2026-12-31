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
} from '../controllers/jobDiscoveryController.js';
import { requireAuth } from '../middleware/auth.js';
import { jobDiscoveryLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use(requireAuth);

// Static discovery, action & internal routes MUST be registered before /:jobId.
router.get('/discover', jobDiscoveryLimiter, handleDiscoverJobs);
router.get('/sources', handleGetJobSources);
router.get('/discovery/diagnostics', handleGetDiscoveryDiagnostics);
router.get('/actions', handleListJobActions);
router.post('/actions', jobDiscoveryLimiter, handleSaveJobAction);
router.delete('/actions/:jobId/:action', jobDiscoveryLimiter, handleRemoveJobAction);
router.post('/companies/register', jobDiscoveryLimiter, handleRegisterCompany);
router.post('/scheduler/tick', jobDiscoveryLimiter, handleRunSchedulerTick);
router.post('/refresh', jobDiscoveryLimiter, handleRefreshJobCatalog);
router.post('/check-availability', jobDiscoveryLimiter, handleCheckJobAvailability);
router.post('/browser-ingest', jobDiscoveryLimiter, handleIngestBrowserJobs);
router.get('/:jobId', jobDiscoveryLimiter, handleGetJobDetail);

export default router;
