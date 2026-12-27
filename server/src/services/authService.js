import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ACCOUNT_STATUS, AUTH_PROVIDERS } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { Session } from '../models/Session.js';
import { User, toPublicUser } from '../models/User.js';
import { AppError } from '../utils/appError.js';
import { assertEmailServiceConfigured, sendOtpEmail } from './emailService.js';
import { verifyGoogleAuthorizationCode } from './googleAuthService.js';
import { consumeEmailOtp, createEmailOtpRecord } from './otpService.js';
import {
  computeRefreshExpiryDate,
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from './tokenService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function assertAccountActive(user) {
  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw new AppError(403, 'This account is not active.', {
      code: 'ACCOUNT_INACTIVE',
    });
  }
}

function sanitizeUserAgent(userAgent) {
  if (typeof userAgent !== 'string' || !userAgent.trim()) {
    return null;
  }
  return userAgent.trim().slice(0, 256);
}

function addProvider(user, provider) {
  if (!Array.isArray(user.providers)) {
    user.providers = [];
  }
  if (!user.providers.includes(provider)) {
    user.providers.push(provider);
  }
}

export async function findOrCreateGoogleUser(
  identity,
  { UserModel = User, now = new Date() } = {}
) {
  const { googleSub, email, emailVerified } = identity;

  if (!emailVerified) {
    throw new AppError(403, 'Google email must be verified.', {
      code: 'GOOGLE_EMAIL_NOT_VERIFIED',
    });
  }

  let user = await UserModel.findOne({ googleSub });

  if (user) {
    assertAccountActive(user);
    addProvider(user, AUTH_PROVIDERS.GOOGLE);
    user.lastLoginAt = now;
    await user.save();
    return user;
  }

  user = await UserModel.findOne({ email });

  if (user) {
    assertAccountActive(user);

    if (!user.emailVerified) {
      throw new AppError(
        409,
        'An unverified account exists for this email. Verify your email with OTP before linking Google.',
        { code: 'ACCOUNT_LINK_VERIFICATION_REQUIRED' }
      );
    }

    if (user.googleSub && user.googleSub !== googleSub) {
      throw new AppError(
        409,
        'This email is already linked to a different Google account.',
        { code: 'GOOGLE_ACCOUNT_CONFLICT' }
      );
    }

    user.googleSub = googleSub;
    addProvider(user, AUTH_PROVIDERS.GOOGLE);
    user.lastLoginAt = now;
    await user.save();
    return user;
  }

  try {
    user = await UserModel.create({
      email,
      emailVerified: true,
      googleSub,
      providers: [AUTH_PROVIDERS.GOOGLE],
      status: ACCOUNT_STATUS.ACTIVE,
      lastLoginAt: now,
    });
    return user;
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await UserModel.findOne({ $or: [{ googleSub }, { email }] });
      if (existing) {
        if (existing.googleSub && existing.googleSub !== googleSub) {
          throw new AppError(409, 'This email is already linked to a different Google account.', {
            code: 'GOOGLE_ACCOUNT_CONFLICT',
          });
        }
        assertAccountActive(existing);
        return existing;
      }
    }
    throw error;
  }
}

export async function findOrCreateEmailUser(
  email,
  { UserModel = User, now = new Date() } = {}
) {
  const normalizedEmail = email.trim().toLowerCase();
  let user = await UserModel.findOne({ email: normalizedEmail });

  if (user) {
    assertAccountActive(user);
    user.emailVerified = true;
    addProvider(user, AUTH_PROVIDERS.EMAIL);
    user.lastLoginAt = now;
    await user.save();
    return user;
  }

  try {
    user = await UserModel.create({
      email: normalizedEmail,
      emailVerified: true,
      providers: [AUTH_PROVIDERS.EMAIL],
      status: ACCOUNT_STATUS.ACTIVE,
      lastLoginAt: now,
    });
    return user;
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await UserModel.findOne({ email: normalizedEmail });
      if (existing) {
        assertAccountActive(existing);
        existing.emailVerified = true;
        addProvider(existing, AUTH_PROVIDERS.EMAIL);
        existing.lastLoginAt = now;
        await existing.save();
        return existing;
      }
    }
    throw error;
  }
}

export async function issueSessionTokens(
  user,
  { userAgent, config = env, SessionModel = Session, now = new Date() } = {}
) {
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken, config);
  const refreshExpiresAt = computeRefreshExpiryDate(config, now);
  const familyId = crypto.randomUUID();

  const session = await SessionModel.create({
    userId: user._id,
    familyId,
    refreshTokenHash,
    previousRefreshTokenHash: null,
    expiresAt: refreshExpiresAt,
    revokedAt: null,
    revokedReason: null,
    lastUsedAt: now,
    userAgent: sanitizeUserAgent(userAgent),
  });

  const { accessToken, expiresIn } = signAccessToken(
    { userId: user._id, sessionId: session._id },
    config
  );

  return {
    accessToken,
    accessTokenExpiresIn: expiresIn,
    refreshToken,
    refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
    user: toPublicUser(user),
  };
}

export async function requestEmailOtp(
  email,
  { config = env, resendClient, EmailOtpModel = EmailOtp, now = new Date() } = {}
) {
  assertDatabaseConnected();
  assertEmailServiceConfigured(config);

  const normalizedEmail = email.trim().toLowerCase();
  const otpRecord = await createEmailOtpRecord(normalizedEmail, {
    config,
    EmailOtpModel,
    now,
  });

  try {
    await sendOtpEmail(
      {
        to: normalizedEmail,
        code: otpRecord.code,
        expiryMinutes: config.otpExpiryMinutes,
      },
      { config, resendClient }
    );
  } catch (error) {
    // Clean up failed OTP record so users can retry without waiting out cooldown.
    await EmailOtpModel.deleteOne({ _id: otpRecord.recordId });
    throw error;
  }

  return {
    message: 'If the email address is valid, a verification code has been sent.',
    expiresInSeconds: config.otpExpiryMinutes * 60,
    cooldownSeconds: otpRecord.cooldownSeconds,
  };
}

export async function authenticateWithEmailOtp(
  { email, otp, userAgent },
  {
    config = env,
    UserModel = User,
    SessionModel = Session,
    EmailOtpModel = EmailOtp,
    now = new Date(),
  } = {}
) {
  assertDatabaseConnected();

  await consumeEmailOtp(email, otp, { config, EmailOtpModel, now });
  const user = await findOrCreateEmailUser(email, { UserModel, now });

  return issueSessionTokens(user, { userAgent, config, SessionModel, now });
}

export async function authenticateWithGoogle(
  { code, codeVerifier, redirectUri, userAgent },
  {
    config = env,
    oauthClient,
    UserModel = User,
    SessionModel = Session,
    now = new Date(),
  } = {}
) {
  assertDatabaseConnected();

  const identity = await verifyGoogleAuthorizationCode(
    { code, codeVerifier, redirectUri },
    { config, oauthClient }
  );

  const user = await findOrCreateGoogleUser(identity, { UserModel, now });
  return issueSessionTokens(user, { userAgent, config, SessionModel, now });
}

export async function rotateRefreshSession(
  refreshToken,
  { config = env, UserModel = User, SessionModel = Session, now = new Date() } = {}
) {
  assertDatabaseConnected();

  const incomingHash = hashRefreshToken(refreshToken, config);
  const session = await SessionModel.findOne({ refreshTokenHash: incomingHash }).select(
    '+refreshTokenHash +previousRefreshTokenHash'
  );

  if (!session) {
    // Detect replay of an already-rotated refresh token and revoke that session.
    const replayedSession = await SessionModel.findOne({
      previousRefreshTokenHash: incomingHash,
    });

    if (replayedSession && !replayedSession.revokedAt) {
      await SessionModel.updateOne(
        { _id: replayedSession._id },
        { $set: { revokedAt: now, revokedReason: 'reuse_detected' } }
      );
      throw new AppError(401, 'Session invalidated due to token reuse. Please sign in again.', {
        code: 'REFRESH_TOKEN_REUSED',
      });
    }

    throw new AppError(401, 'Invalid or expired refresh token.', {
      code: 'INVALID_REFRESH_TOKEN',
    });
  }

  if (session.revokedAt) {
    throw new AppError(401, 'Session has been revoked. Please sign in again.', {
      code: 'SESSION_REVOKED',
    });
  }

  if (new Date(session.expiresAt).getTime() <= now.getTime()) {
    throw new AppError(401, 'Refresh token expired. Please sign in again.', {
      code: 'REFRESH_TOKEN_EXPIRED',
    });
  }

  const user = await UserModel.findById(session.userId);
  if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) {
    await SessionModel.updateOne(
      { _id: session._id },
      { $set: { revokedAt: now, revokedReason: 'account_inactive' } }
    );
    throw new AppError(403, 'Account is not active.', { code: 'ACCOUNT_INACTIVE' });
  }

  const nextRefreshToken = generateRefreshToken();
  const nextRefreshTokenHash = hashRefreshToken(nextRefreshToken, config);
  const nextExpiresAt = computeRefreshExpiryDate(config, now);

  const rotated = await SessionModel.findOneAndUpdate(
    {
      _id: session._id,
      refreshTokenHash: incomingHash,
      revokedAt: null,
    },
    {
      $set: {
        refreshTokenHash: nextRefreshTokenHash,
        previousRefreshTokenHash: incomingHash,
        expiresAt: nextExpiresAt,
        lastUsedAt: now,
      },
    },
    {
      returnDocument: 'after',
    }
  );

  if (!rotated) {
    throw new AppError(401, 'Refresh token has already been rotated. Please sign in again.', {
      code: 'REFRESH_TOKEN_CONFLICT',
    });
  }

  const { accessToken, expiresIn } = signAccessToken(
    { userId: user._id, sessionId: session._id },
    config
  );

  return {
    accessToken,
    accessTokenExpiresIn: expiresIn,
    refreshToken: nextRefreshToken,
    refreshTokenExpiresAt: nextExpiresAt.toISOString(),
    user: toPublicUser(user),
  };
}

export async function revokeSession(
  { refreshToken, sessionId },
  { config = env, SessionModel = Session, now = new Date() } = {}
) {
  assertDatabaseConnected();

  if (sessionId) {
    await SessionModel.updateOne(
      { _id: sessionId, revokedAt: null },
      { $set: { revokedAt: now, revokedReason: 'logout' } }
    );
  }

  if (refreshToken && config.refreshTokenSecret) {
    const tokenHash = hashRefreshToken(refreshToken, config);
    await SessionModel.updateOne(
      {
        $or: [{ refreshTokenHash: tokenHash }, { previousRefreshTokenHash: tokenHash }],
        revokedAt: null,
      },
      { $set: { revokedAt: now, revokedReason: 'logout' } }
    );
  }

  return { ok: true, message: 'Logged out successfully.' };
}
