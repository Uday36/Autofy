import { Router } from 'express';
import {
  handleAnalyzeJob,
  handleDeleteJobAnalysis,
  handleGetJobAnalysis,
  handleListJobAnalyses,
} from '../controllers/jobAnalysisController.js';
import { requireAuth } from '../middleware/auth.js';
import { jobAnalysisLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { analyzeJobSchema } from '../validators/jobAnalysisValidators.js';

const router = Router();

// Every job analysis route requires authentication and enforces user ownership via req.auth.userId.
router.use(requireAuth);

router.post('/', jobAnalysisLimiter, validateBody(analyzeJobSchema), handleAnalyzeJob);
router.get('/', handleListJobAnalyses);
router.get('/:id', handleGetJobAnalysis);
router.delete('/:id', handleDeleteJobAnalysis);

export default router;
