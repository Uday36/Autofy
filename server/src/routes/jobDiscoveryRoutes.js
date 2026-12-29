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
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use(requireAuth);

// Static discovery, action & internal routes MUST be registered before /:jobId.
router.get('/discover', applicationAnswerLimiter, handleDiscoverJobs);
router.get('/sources', handleGetJobSources);
router.get('/discovery/diagnostics', handleGetDiscoveryDiagnostics);
router.get('/actions', handleListJobActions);
router.post('/actions', applicationAnswerLimiter, handleSaveJobAction);
router.delete('/actions/:jobId/:action', applicationAnswerLimiter, handleRemoveJobAction);
router.post('/companies/register', applicationAnswerLimiter, handleRegisterCompany);
router.post('/scheduler/tick', applicationAnswerLimiter, handleRunSchedulerTick);
router.post('/refresh', applicationAnswerLimiter, handleRefreshJobCatalog);
router.post('/check-availability', applicationAnswerLimiter, handleCheckJobAvailability);
router.post('/browser-ingest', applicationAnswerLimiter, handleIngestBrowserJobs);
router.get('/:jobId', applicationAnswerLimiter, handleGetJobDetail);

export default router;
