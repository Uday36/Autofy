import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function userOrIpKey(req) {
  if (req.auth?.userId) {
    return `user:${req.auth.userId}`;
  }
  return `ip:${req.ip || 'unknown'}`;
}

function createRateLimitHandler(errorMessage, code, service) {
  return (req, res) => {
    const resetMs = req.rateLimit?.resetTime ? new Date(req.rateLimit.resetTime).getTime() : 0;
    const retryAfterSeconds = resetMs
      ? Math.max(1, Math.ceil((resetMs - Date.now()) / 1000))
      : 60;
    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      error: errorMessage,
      code,
      service,
      retryAfterSeconds,
    });
  };
}

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Too many requests to Autofy API. Please wait a moment and try again.',
    'API_RATE_LIMITED',
    'autofy_api'
  ),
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
  windowMs: env.otpRateLimitWindowMs,
  limit: env.otpIpMaxPerWindow,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createRateLimitHandler(
    'Too many verification code requests from this IP. Please try again later.',
    'OTP_IP_RATE_LIMITED',
    'email_otp_ip'
  ),
});

export const otpSendEmailLimiter = rateLimit({
  windowMs: env.otpRateLimitWindowMs,
  limit: env.otpMaxPerEmailWindow,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    const rawEmail = req.body?.email;
    if (typeof rawEmail === 'string' && rawEmail.trim()) {
      return `email:${rawEmail.trim().toLowerCase()}`;
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  handler: createRateLimitHandler(
    'Too many verification code requests for this email. Please try again later.',
    'OTP_EMAIL_RATE_LIMITED',
    'email_otp'
  ),
});

export const otpVerifyIpLimiter = rateLimit({
  windowMs: env.otpRateLimitWindowMs,
  limit: env.otpVerifyIpMaxPerWindow,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createRateLimitHandler(
    'Too many verification attempts. Please try again later.',
    'OTP_VERIFY_IP_RATE_LIMITED',
    'email_otp_verify'
  ),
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

export const applicationEmailGenerateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Auto Email AI generation rate limit reached. Please wait a moment and try again.',
    'EMAIL_GENERATE_RATE_LIMITED',
    'auto_email_ai'
  ),
});

export const applicationEmailConnectLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Too many Gmail connection attempts. Please wait a few minutes and try again.',
    'GMAIL_CONNECT_RATE_LIMITED',
    'gmail_oauth'
  ),
});

export const applicationEmailSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 450,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Auto Email send rate limit reached. Please wait a moment and retry remaining recipients.',
    'GMAIL_SEND_RATE_LIMITED',
    'auto_email_send'
  ),
});

export const applicationEmailOperationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 450,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Auto Email operation sync rate limit reached. Please wait briefly and try again.',
    'EMAIL_OPERATION_RATE_LIMITED',
    'auto_email_operations'
  ),
});

export const jobDiscoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Job Discovery rate limit reached. Please wait a moment and try again.',
    'JOB_DISCOVERY_RATE_LIMITED',
    'job_discovery'
  ),
});

export const agentTaskLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Auto Apply task sync rate limit reached. Pausing sync briefly.',
    'AUTO_APPLY_TASK_RATE_LIMITED',
    'auto_apply_tasks'
  ),
});

export const agentReasonLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 45,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  handler: createRateLimitHandler(
    'Auto Apply AI reasoning rate limit reached. Please wait a moment and try again.',
    'AI_REASON_RATE_LIMITED',
    'auto_apply_ai_reasoning'
  ),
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
