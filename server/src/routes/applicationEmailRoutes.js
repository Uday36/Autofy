import { Router } from 'express';
import {
  handleGenerateApplicationEmail,
  handleSendGmailEmail,
} from '../controllers/applicationEmailController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  generateApplicationEmailSchema,
  sendGmailEmailSchema,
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
  '/gmail-send',
  applicationAnswerLimiter,
  validateBody(sendGmailEmailSchema),
  handleSendGmailEmail
);

export default router;
