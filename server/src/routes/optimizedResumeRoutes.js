import { Router } from 'express';
import {
  handleDeleteOptimizedResume,
  handleDownloadOptimizedResumePdf,
  handleGenerateOptimizedResume,
  handleGetOptimizedResume,
  handleListOptimizedResumes,
  handleUpdateOptimizedResume,
} from '../controllers/optimizedResumeController.js';
import { requireAuth } from '../middleware/auth.js';
import { resumeOptimizationLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  optimizeResumeSchema,
  updateOptimizedResumeSchema,
} from '../validators/optimizedResumeValidators.js';

const router = Router();

// Every optimized resume route requires authentication and enforces user ownership via req.auth.userId.
router.use(requireAuth);

router.post('/', resumeOptimizationLimiter, validateBody(optimizeResumeSchema), handleGenerateOptimizedResume);
router.get('/', handleListOptimizedResumes);
router.get('/:id', handleGetOptimizedResume);
router.put('/:id', validateBody(updateOptimizedResumeSchema), handleUpdateOptimizedResume);
router.get('/:id/download', handleDownloadOptimizedResumePdf);
router.delete('/:id', handleDeleteOptimizedResume);

export default router;
