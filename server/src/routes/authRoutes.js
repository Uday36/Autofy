import { Router } from 'express';
import {
  handleGetMe,
  handleGoogleAuth,
  handleLogout,
  handleRefreshToken,
  handleSendEmailOtp,
  handleVerifyEmailOtp,
} from '../controllers/authController.js';
import { attachOptionalSessionId, requireAuth } from '../middleware/auth.js';
import {
  authGeneralLimiter,
  otpSendEmailLimiter,
  otpSendIpLimiter,
  otpVerifyIpLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  googleAuthSchema,
  logoutSchema,
  refreshSchema,
  sendOtpSchema,
  verifyOtpSchema,
} from '../validators/authValidators.js';

const router = Router();

router.use(authGeneralLimiter);

router.post('/google', validateBody(googleAuthSchema), handleGoogleAuth);

router.post(
  '/email/send-otp',
  otpSendIpLimiter,
  validateBody(sendOtpSchema),
  otpSendEmailLimiter,
  handleSendEmailOtp
);

router.post(
  '/email/verify-otp',
  otpVerifyIpLimiter,
  validateBody(verifyOtpSchema),
  handleVerifyEmailOtp
);

router.post('/refresh', validateBody(refreshSchema), handleRefreshToken);
router.post('/logout', attachOptionalSessionId, validateBody(logoutSchema), handleLogout);
router.get('/me', requireAuth, handleGetMe);

export default router;
