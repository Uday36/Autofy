import mongoose from 'mongoose';
import { ACCOUNT_STATUS } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { Session } from '../models/Session.js';
import { User, toPublicUser } from '../models/User.js';
import { verifyAccessToken } from '../services/tokenService.js';
import { AppError } from '../utils/appError.js';

function extractBearerToken(authorizationHeader) {
  if (typeof authorizationHeader !== 'string') {
    return null;
  }

  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }

  return parts[1] || null;
}

export function createRequireAuth({
  config = env,
  SessionModel = Session,
  UserModel = User,
} = {}) {
  return async function requireAuth(req, _res, next) {
    try {
      const token = extractBearerToken(req.headers.authorization);
      if (!token) {
        throw new AppError(401, 'Authentication required.', { code: 'AUTH_REQUIRED' });
      }

      const { userId, sessionId } = verifyAccessToken(token, config);

      if (
        !mongoose.Types.ObjectId.isValid(userId) ||
        !mongoose.Types.ObjectId.isValid(sessionId)
      ) {
        throw new AppError(401, 'Invalid access token.', { code: 'INVALID_ACCESS_TOKEN' });
      }

      if (mongoose.connection.readyState !== 1) {
        throw new AppError(503, 'Database is currently unavailable.', {
          code: 'DATABASE_UNAVAILABLE',
        });
      }

      const now = new Date();
      const session = await SessionModel.findOne({
        _id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { $gt: now },
      }).lean();

      if (!session) {
        throw new AppError(401, 'Session is no longer valid. Please sign in again.', {
          code: 'SESSION_INVALID',
        });
      }

      const user = await UserModel.findById(userId);
      if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) {
        throw new AppError(403, 'This account is not active.', {
          code: 'ACCOUNT_INACTIVE',
        });
      }

      req.auth = {
        userId: String(user._id),
        sessionId: String(session._id),
        user,
        publicUser: toPublicUser(user),
      };

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function attachOptionalSessionId(req, _res, next) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return next();
  }

  try {
    const { sessionId } = verifyAccessToken(token, env);
    if (mongoose.Types.ObjectId.isValid(sessionId)) {
      req.optionalSessionId = sessionId;
    }
  } catch {
    // Expired or invalid access token on logout should not block revoking by refreshToken.
  }

  return next();
}

export const requireAuth = createRequireAuth();
