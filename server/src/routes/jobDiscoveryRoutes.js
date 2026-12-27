import { Router } from 'express';
import { handleDiscoverJobs } from '../controllers/jobDiscoveryController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use(requireAuth);

router.get('/discover', applicationAnswerLimiter, handleDiscoverJobs);

export default router;
