import rateLimit from 'express-rate-limit';

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please try again later.',
  },
});

export const authGeneralLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many authentication requests. Please try again later.',
  },
});

export const otpSendIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many verification code requests from this IP. Please try again later.',
  },
});

export const otpSendEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    const rawEmail = req.body?.email;
    if (typeof rawEmail === 'string' && rawEmail.trim()) {
      return `email:${rawEmail.trim().toLowerCase()}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  message: {
    error: 'Too many verification code requests for this email. Please try again later.',
  },
});

export const otpVerifyIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many verification attempts. Please try again later.',
  },
});

export const resumeUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many resume uploads. Please wait a few minutes and try again.',
  },
});

export const jobAnalysisLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    if (req.auth?.userId) {
      return `user:${req.auth.userId}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  message: {
    error: 'Too many job analysis requests. Please wait a few minutes and try again.',
  },
});

export const resumeOptimizationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    if (req.auth?.userId) {
      return `user:${req.auth.userId}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  message: {
    error: 'Too many resume optimization requests. Please wait a few minutes and try again.',
  },
});

export const coverLetterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    if (req.auth?.userId) {
      return `user:${req.auth.userId}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  message: {
    error: 'Too many cover letter generation requests. Please wait a few minutes and try again.',
  },
});

export const applicationAnswerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    if (req.auth?.userId) {
      return `user:${req.auth.userId}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  message: {
    error: 'Too many AI answer requests. Please wait a few minutes and try again.',
  },
});

export const accountActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    if (req.auth?.userId) {
      return `user:${req.auth.userId}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  message: {
    error: 'Too many account requests. Please wait a few minutes and try again.',
  },
});
