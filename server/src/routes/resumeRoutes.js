import { Router } from 'express';
import {
  handleDeleteResume,
  handleDownloadResume,
  handleGetCurrentResume,
  handleGetParsedResume,
  handleUploadResume,
} from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/auth.js';
import { resumeUploadLimiter } from '../middleware/rateLimiter.js';
import { uploadResumeMiddleware } from '../middleware/upload.js';

const router = Router();

// Every resume endpoint requires a valid authenticated session and scopes queries by req.auth.userId.
router.use(requireAuth);

router.post('/upload', resumeUploadLimiter, uploadResumeMiddleware, handleUploadResume);
router.get('/current', handleGetCurrentResume);
router.get('/current/parsed', handleGetParsedResume);
router.get('/current/download', handleDownloadResume);
router.delete('/current', handleDeleteResume);

export default router;
