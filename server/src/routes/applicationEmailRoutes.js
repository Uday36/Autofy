import { Router } from 'express';
import {
  handleConnectGmail,
  handleCreateEmailOperation,
  handleDisconnectGmail,
  handleGenerateApplicationEmail,
  handleGetEmailOperation,
  handleGetGmailStatus,
  handleListEmailOperations,
  handleProcessEmailOperation,
  handleRetryEmailOperation,
  handleSendGmailEmail,
  handleVerifyEmailOperation,
  handleVerifyGmailSend,
} from '../controllers/applicationEmailController.js';
import { requireAuth } from '../middleware/auth.js';
import {
  applicationEmailConnectLimiter,
  applicationEmailGenerateLimiter,
  applicationEmailOperationLimiter,
  applicationEmailSendLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  connectGmailSchema,
  createEmailOperationSchema,
  generateApplicationEmailSchema,
  processEmailOperationSchema,
  retryEmailOperationSchema,
  sendGmailEmailSchema,
  verifyGmailSendSchema,
} from '../validators/applicationEmailValidators.js';

const router = Router();
router.use(requireAuth);

router.post(
  '/generate',
  applicationEmailGenerateLimiter,
  validateBody(generateApplicationEmailSchema),
  handleGenerateApplicationEmail
);

router.get('/gmail-status', handleGetGmailStatus);

router.post(
  '/gmail-connect',
  applicationEmailConnectLimiter,
  validateBody(connectGmailSchema),
  handleConnectGmail
);

router.delete('/gmail-disconnect', handleDisconnectGmail);

router.post(
  '/gmail-send',
  applicationEmailSendLimiter,
  validateBody(sendGmailEmailSchema),
  handleSendGmailEmail
);

router.post(
  '/gmail-verify',
  applicationEmailSendLimiter,
  validateBody(verifyGmailSendSchema),
  handleVerifyGmailSend
);

// Persistent server-backed Normal (1-2) & Bulk (3-200) Email Operations
router.post(
  '/operations',
  applicationEmailOperationLimiter,
  validateBody(createEmailOperationSchema),
  handleCreateEmailOperation
);

router.get('/operations', applicationEmailOperationLimiter, handleListEmailOperations);

router.get(
  '/operations/:operationId',
  applicationEmailOperationLimiter,
  handleGetEmailOperation
);

router.post(
  '/operations/:operationId/process',
  applicationEmailOperationLimiter,
  validateBody(processEmailOperationSchema),
  handleProcessEmailOperation
);

router.post(
  '/operations/:operationId/retry-failed',
  applicationEmailOperationLimiter,
  validateBody(retryEmailOperationSchema),
  handleRetryEmailOperation
);

router.post(
  '/operations/:operationId/verify-uncertain',
  applicationEmailOperationLimiter,
  handleVerifyEmailOperation
);

export default router;
