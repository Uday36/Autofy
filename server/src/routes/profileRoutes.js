import { Router } from 'express';
import {
  handleGetProfile,
  handleGetResumeComparison,
  handleResumeSync,
  handleUpdateProfile,
} from '../controllers/profileController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  resumeSyncSchema,
  updateProfileSchema,
} from '../validators/profileValidators.js';

const router = Router();

// Every profile route requires an authenticated session and isolates data by req.auth.userId.
router.use(requireAuth);

router.get('/', handleGetProfile);
router.put('/', validateBody(updateProfileSchema), handleUpdateProfile);
router.get('/resume-comparison', handleGetResumeComparison);
router.post('/resume-sync', validateBody(resumeSyncSchema), handleResumeSync);

export default router;
