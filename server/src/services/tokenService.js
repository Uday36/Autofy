import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const TOKEN_ISSUER = 'fillo-api';
const TOKEN_AUDIENCE = 'fillo-extension';

function requireTokenSecrets(config) {
  if (!config.accessTokenSecret || !config.refreshTokenSecret) {
    throw new AppError(
      503,
      'Authentication token secrets are not configured on the server.',
      { code: 'TOKEN_AUTH_NOT_CONFIGURED' }
    );
  }
}

export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

export function hashRefreshToken(refreshToken, config = env) {
  requireTokenSecrets(config);
  return crypto
    .createHmac('sha256', config.refreshTokenSecret)
    .update(refreshToken)
    .digest('hex');
}

export function signAccessToken({ userId, sessionId }, config = env) {
  requireTokenSecrets(config);

  const token = jwt.sign(
    {
      sub: String(userId),
      sid: String(sessionId),
      type: 'access',
    },
    config.accessTokenSecret,
    {
      algorithm: 'HS256',
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
      expiresIn: config.accessTokenTtlSeconds,
    }
  );

  return {
    accessToken: token,
    expiresIn: config.accessTokenTtlSeconds,
  };
}

export function verifyAccessToken(token, config = env) {
  requireTokenSecrets(config);

  try {
    const payload = jwt.verify(token, config.accessTokenSecret, {
      algorithms: ['HS256'],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });

    if (
      !payload ||
      typeof payload !== 'object' ||
      payload.type !== 'access' ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string'
    ) {
      throw new AppError(401, 'Invalid access token.', { code: 'INVALID_ACCESS_TOKEN' });
    }

    return {
      userId: payload.sub,
      sessionId: payload.sid,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error?.name === 'TokenExpiredError') {
      throw new AppError(401, 'Access token expired.', { code: 'ACCESS_TOKEN_EXPIRED' });
    }

    throw new AppError(401, 'Invalid access token.', { code: 'INVALID_ACCESS_TOKEN' });
  }
}

export function computeRefreshExpiryDate(config = env, now = new Date()) {
  return new Date(now.getTime() + config.refreshTokenTtlSeconds * 1000);
}
