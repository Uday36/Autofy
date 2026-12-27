import { Router } from 'express';
import {
  handleCreateGmailDraft,
  handleGenerateApplicationEmail,
} from '../controllers/applicationEmailController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  createGmailDraftSchema,
  generateApplicationEmailSchema,
} from '../validators/applicationEmailValidators.js';

const router = Router();
router.use(requireAuth);

router.post(
  '/generate',
  applicationAnswerLimiter,
  validateBody(generateApplicationEmailSchema),
  handleGenerateApplicationEmail
);

router.post(
  '/gmail-draft',
  applicationAnswerLimiter,
  validateBody(createGmailDraftSchema),
  handleCreateGmailDraft
);

export default router;
