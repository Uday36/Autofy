import { Router } from 'express';
import {
  handleCheckJobAvailability,
  handleDiscoverJobs,
  handleGetJobSources,
  handleRefreshJobCatalog,
} from '../controllers/jobDiscoveryController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use(requireAuth);

router.get('/discover', applicationAnswerLimiter, handleDiscoverJobs);
router.get('/sources', handleGetJobSources);
router.post('/refresh', applicationAnswerLimiter, handleRefreshJobCatalog);
router.post('/check-availability', applicationAnswerLimiter, handleCheckJobAvailability);

export default router;
