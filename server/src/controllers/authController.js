import { env } from '../config/env.js';
import {
  authenticateWithEmailOtp,
  authenticateWithGoogle,
  requestEmailOtp,
  revokeSession,
  rotateRefreshSession,
} from '../services/authService.js';

export async function handleGoogleAuth(req, res, next) {
  if (!env.isProduction) {
    console.info('[auth][google] POST /api/auth/google received.', {
      redirectUri: req.body.redirectUri,
      hasCode: Boolean(req.body.code),
      hasCodeVerifier: Boolean(req.body.codeVerifier),
    });
  }

  try {
    const result = await authenticateWithGoogle({
      code: req.body.code,
      codeVerifier: req.body.codeVerifier,
      redirectUri: req.body.redirectUri,
      userAgent: req.get('user-agent'),
    });

    if (!env.isProduction) {
      console.info('[auth][google] Authentication completed successfully.');
    }

    return res.status(200).json(result);
  } catch (error) {
    if (!env.isProduction) {
      console.warn('[auth][google] Authentication failed.', {
        statusCode: error?.statusCode || 500,
        code: error?.code || null,
      });
    }
    return next(error);
  }
}

export async function handleSendEmailOtp(req, res, next) {
  try {
    const result = await requestEmailOtp(req.body.email);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleVerifyEmailOtp(req, res, next) {
  try {
    const result = await authenticateWithEmailOtp({
      email: req.body.email,
      otp: req.body.otp,
      userAgent: req.get('user-agent'),
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleRefreshToken(req, res, next) {
  try {
    const result = await rotateRefreshSession(req.body.refreshToken);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleLogout(req, res, next) {
  try {
    const result = await revokeSession({
      refreshToken: req.body?.refreshToken,
      sessionId: req.optionalSessionId,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export function handleGetMe(req, res) {
  return res.status(200).json({
    user: req.auth.publicUser,
  });
}
