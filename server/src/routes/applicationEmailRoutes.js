import { Router } from 'express';
import {
  handleConnectGmail,
  handleDisconnectGmail,
  handleGenerateApplicationEmail,
  handleGetGmailStatus,
  handleSendGmailEmail,
} from '../controllers/applicationEmailController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  connectGmailSchema,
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

router.get('/gmail-status', handleGetGmailStatus);

router.post(
  '/gmail-connect',
  applicationAnswerLimiter,
  validateBody(connectGmailSchema),
  handleConnectGmail
);

router.delete('/gmail-disconnect', handleDisconnectGmail);

router.post(
  '/gmail-send',
  applicationAnswerLimiter,
  validateBody(sendGmailEmailSchema),
  handleSendGmailEmail
);

export default router;
