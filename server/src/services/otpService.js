import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { AppError } from '../utils/appError.js';

function getOtpHmacKey(config) {
  if (!config.refreshTokenSecret) {
    throw new AppError(
      503,
      'Authentication token secrets are not configured on the server.',
      { code: 'TOKEN_AUTH_NOT_CONFIGURED' }
    );
  }
  return crypto
    .createHmac('sha256', config.refreshTokenSecret)
    .update('fillo-email-otp-v1')
    .digest();
}

export function generateOtpCode() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashOtpCode(email, code, config = env) {
  const key = getOtpHmacKey(config);
  const normalizedEmail = email.trim().toLowerCase();
  return crypto
    .createHmac('sha256', key)
    .update(`${normalizedEmail}:${code}`)
    .digest('hex');
}

export function verifyOtpHash(expectedHash, providedHash) {
  if (
    typeof expectedHash !== 'string' ||
    typeof providedHash !== 'string' ||
    expectedHash.length !== providedHash.length
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(expectedHash, 'hex'),
    Buffer.from(providedHash, 'hex')
  );
}

export async function createEmailOtpRecord(
  email,
  { config = env, EmailOtpModel = EmailOtp, now = new Date() } = {}
) {
  const normalizedEmail = email.trim().toLowerCase();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  const recentCount = await EmailOtpModel.countDocuments({
    email: normalizedEmail,
    createdAt: { $gte: oneHourAgo },
  });

  if (recentCount >= config.otpMaxPerHour) {
    throw new AppError(
      429,
      'Too many verification codes requested for this email. Please try again later.',
      {
        code: 'OTP_HOURLY_LIMIT',
        retryAfterSeconds: 60 * 15,
      }
    );
  }

  const latest = await EmailOtpModel.findOne({ email: normalizedEmail })
    .sort({ createdAt: -1 })
    .select('lastSentAt')
    .lean();

  if (latest?.lastSentAt) {
    const elapsedSeconds = Math.floor((now.getTime() - new Date(latest.lastSentAt).getTime()) / 1000);
    const remainingSeconds = config.otpResendCooldownSeconds - elapsedSeconds;

    if (remainingSeconds > 0) {
      throw new AppError(
        429,
        `Please wait ${remainingSeconds} seconds before requesting another code.`,
        {
          code: 'OTP_COOLDOWN',
          retryAfterSeconds: remainingSeconds,
        }
      );
    }
  }

  const code = generateOtpCode();
  const codeHash = hashOtpCode(normalizedEmail, code, config);
  const expiresAt = new Date(now.getTime() + config.otpExpiryMinutes * 60 * 1000);

  // Invalidate any prior unconsumed OTPs for this email so only the newest code works.
  await EmailOtpModel.updateMany(
    { email: normalizedEmail, consumedAt: null },
    { $set: { consumedAt: now } }
  );

  const record = await EmailOtpModel.create({
    email: normalizedEmail,
    codeHash,
    expiresAt,
    attempts: 0,
    maxAttempts: config.otpMaxAttempts,
    consumedAt: null,
    lastSentAt: now,
  });

  return {
    recordId: record._id,
    code,
    expiresAt,
    cooldownSeconds: config.otpResendCooldownSeconds,
  };
}

export async function consumeEmailOtp(
  email,
  otpCode,
  { config = env, EmailOtpModel = EmailOtp, now = new Date() } = {}
) {
  const normalizedEmail = email.trim().toLowerCase();

  const record = await EmailOtpModel.findOne({
    email: normalizedEmail,
    consumedAt: null,
  })
    .sort({ createdAt: -1 })
    .select('+codeHash');

  if (!record) {
    throw new AppError(400, 'Invalid or expired verification code.', {
      code: 'OTP_INVALID_OR_EXPIRED',
    });
  }

  if (new Date(record.expiresAt).getTime() <= now.getTime()) {
    await EmailOtpModel.updateOne(
      { _id: record._id, consumedAt: null },
      { $set: { consumedAt: now } }
    );
    throw new AppError(400, 'Invalid or expired verification code.', {
      code: 'OTP_INVALID_OR_EXPIRED',
    });
  }

  if (record.attempts >= record.maxAttempts) {
    await EmailOtpModel.updateOne(
      { _id: record._id, consumedAt: null },
      { $set: { consumedAt: now } }
    );
    throw new AppError(429, 'Too many invalid attempts. Please request a new verification code.', {
      code: 'OTP_MAX_ATTEMPTS',
    });
  }

  const providedHash = hashOtpCode(normalizedEmail, otpCode, config);
  const matches = verifyOtpHash(record.codeHash, providedHash);

  if (!matches) {
    const nextAttempts = record.attempts + 1;
    const update =
      nextAttempts >= record.maxAttempts
        ? { $inc: { attempts: 1 }, $set: { consumedAt: now } }
        : { $inc: { attempts: 1 } };

    await EmailOtpModel.updateOne({ _id: record._id, consumedAt: null }, update);

    if (nextAttempts >= record.maxAttempts) {
      throw new AppError(
        429,
        'Too many invalid attempts. Please request a new verification code.',
        { code: 'OTP_MAX_ATTEMPTS' }
      );
    }

    throw new AppError(400, 'Invalid or expired verification code.', {
      code: 'OTP_INVALID_OR_EXPIRED',
    });
  }

  // Atomic single-use consumption prevents concurrent replay of the same OTP.
  const consumed = await EmailOtpModel.findOneAndUpdate(
    {
      _id: record._id,
      consumedAt: null,
      expiresAt: { $gt: now },
      attempts: { $lt: record.maxAttempts },
    },
    {
      $set: { consumedAt: now },
    },
    {
      returnDocument: 'after',
    }
  );

  if (!consumed) {
    throw new AppError(400, 'Invalid or expired verification code.', {
      code: 'OTP_INVALID_OR_EXPIRED',
    });
  }

  return true;
}
