import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { parsePositiveIntWithFallback } = await import('../src/config/env.js');
const {
  consumeEmailOtp,
  createEmailOtpRecord,
  normalizeOtpEnvironment,
} = await import('../src/services/otpService.js');
const { classifyResendError, sendOtpEmail } = await import('../src/services/emailService.js');

function matchOtpFilter(doc, filter = {}) {
  for (const [k, v] of Object.entries(filter)) {
    if (k === '$or') {
      if (!v.some((sub) => matchOtpFilter(doc, sub))) return false;
      continue;
    }
    const val = doc[k];
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if ('$gte' in v && !(new Date(val).getTime() >= new Date(v.$gte).getTime())) return false;
      if ('$gt' in v && !(new Date(val).getTime() > new Date(v.$gt).getTime())) return false;
      if ('$lt' in v && !(Number(val) < Number(v.$lt))) return false;
      if ('$exists' in v && (val !== undefined) !== Boolean(v.$exists)) return false;
      continue;
    }
    if (v === null) {
      if (val !== null && val !== undefined) return false;
      continue;
    }
    if (val !== v) return false;
  }
  return true;
}

function createMemoryOtpModel() {
  const rows = [];
  let seq = 0;
  return {
    rows,
    countDocuments: async (filter) => rows.filter((r) => matchOtpFilter(r, filter)).length,
    findOne: (filter) => ({
      sort: () => ({
        select: () => {
          const matches = rows
            .filter((r) => matchOtpFilter(r, filter))
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          const top = matches[0] || null;
          return {
            lean: async () => (top ? { ...top } : null),
            then: (res, rej) => Promise.resolve(top).then(res, rej),
          };
        },
      }),
    }),
    updateMany: async (filter, update) => {
      for (const r of rows) {
        if (matchOtpFilter(r, filter) && update.$set) {
          Object.assign(r, update.$set);
        }
      }
    },
    updateOne: async (filter, update) => {
      const r = rows.find((doc) => matchOtpFilter(doc, filter));
      if (r) {
        if (update.$set) Object.assign(r, update.$set);
        if (update.$inc) {
          for (const [k, d] of Object.entries(update.$inc)) r[k] = (r[k] || 0) + d;
        }
      }
    },
    findOneAndUpdate: async (filter, update) => {
      const r = rows.find((doc) => matchOtpFilter(doc, filter));
      if (!r) return null;
      if (update.$set) Object.assign(r, update.$set);
      return r;
    },
    create: async (doc) => {
      const created = { _id: `otp_${++seq}`, createdAt: new Date(doc.lastSentAt || Date.now()), ...doc };
      rows.push(created);
      return created;
    },
  };
}

function baseConfig(nodeEnv = 'development', overrides = {}) {
  return {
    nodeEnv,
    refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
    otpExpiryMinutes: 10,
    otpResendCooldownSeconds: 60,
    otpMaxAttempts: 5,
    otpMaxPerHour: 5,
    otpHourlyRetryAfterSeconds: 900,
    resendApiKey: 're_test_mock_key',
    emailFrom: 'Autofy <noreply@verified-example.com>',
    ...overrides,
  };
}

describe('Email OTP Reliability — Env Isolation, Configurable Limits & Accurate Errors', () => {
  it('safely falls back to defaults for missing or invalid OTP env values', () => {
    assert.equal(parsePositiveIntWithFallback(undefined, 5, 1, 50), 5);
    assert.equal(parsePositiveIntWithFallback('', 60, 5, 600), 60);
    assert.equal(parsePositiveIntWithFallback('abc', 10, 1, 60), 10);
    assert.equal(parsePositiveIntWithFallback('0', 5, 1, 50), 5);
    assert.equal(parsePositiveIntWithFallback('999', 5, 1, 50), 5);
    assert.equal(parsePositiveIntWithFallback('12', 5, 1, 50), 12);
    assert.equal(normalizeOtpEnvironment('development'), 'development');
    assert.equal(normalizeOtpEnvironment('production'), 'production');
    assert.equal(normalizeOtpEnvironment('unknown'), 'production');
  });

  it('allows independent OTP requests & verification for the same email across Production and Local Development', async () => {
    const EmailOtpModel = createMemoryOtpModel();
    const t0 = new Date('2027-01-01T10:00:00Z');
    const prodCfg = baseConfig('production');
    const devCfg = baseConfig('development');

    const prodOtp = await createEmailOtpRecord('user@example.com', {
      config: prodCfg,
      EmailOtpModel,
      now: t0,
    });
    // Immediate request in Local Development MUST NOT be blocked by Production cooldown
    // and MUST NOT invalidate Production's active OTP!
    const devOtp = await createEmailOtpRecord('user@example.com', {
      config: devCfg,
      EmailOtpModel,
      now: new Date(t0.getTime() + 2000),
    });

    assert.equal(
      await consumeEmailOtp('user@example.com', prodOtp.code, {
        config: prodCfg,
        EmailOtpModel,
        now: new Date(t0.getTime() + 5000),
      }),
      true
    );
    assert.equal(
      await consumeEmailOtp('user@example.com', devOtp.code, {
        config: devCfg,
        EmailOtpModel,
        now: new Date(t0.getTime() + 6000),
      }),
      true
    );
  });

  it('maintains independent limits per email and allows login again after window/cooldown expires', async () => {
    const EmailOtpModel = createMemoryOtpModel();
    const cfg = baseConfig('development', { otpMaxPerHour: 2, otpResendCooldownSeconds: 30 });
    const t0 = new Date('2027-01-01T10:00:00Z');

    await createEmailOtpRecord('alice@example.com', { config: cfg, EmailOtpModel, now: t0 });
    await createEmailOtpRecord('alice@example.com', {
      config: cfg,
      EmailOtpModel,
      now: new Date(t0.getTime() + 35_000),
    });

    // 3rd request for Alice within 1 hour hits OTP_HOURLY_LIMIT
    await assert.rejects(
      () =>
        createEmailOtpRecord('alice@example.com', {
          config: cfg,
          EmailOtpModel,
          now: new Date(t0.getTime() + 70_000),
        }),
      (err) => err.code === 'OTP_HOURLY_LIMIT' && err.statusCode === 429
    );

    // Bob is completely unaffected by Alice's limit!
    const bobOtp = await createEmailOtpRecord('bob@example.com', {
      config: cfg,
      EmailOtpModel,
      now: new Date(t0.getTime() + 70_000),
    });
    assert.ok(bobOtp.code.length === 6);

    // Alice succeeds again once the 1-hour window has expired!
    const aliceLater = await createEmailOtpRecord('alice@example.com', {
      config: cfg,
      EmailOtpModel,
      now: new Date(t0.getTime() + 61 * 60_000),
    });
    assert.ok(aliceLater.code.length === 6);
  });

  it('protects against invalid OTP and excessive verification attempts', async () => {
    const EmailOtpModel = createMemoryOtpModel();
    const cfg = baseConfig('development', { otpMaxAttempts: 3 });
    const t0 = new Date('2027-01-01T10:00:00Z');
    const created = await createEmailOtpRecord('sec@example.com', {
      config: cfg,
      EmailOtpModel,
      now: t0,
    });
    const wrong = created.code === '000000' ? '111111' : '000000';

    await assert.rejects(
      () => consumeEmailOtp('sec@example.com', wrong, { config: cfg, EmailOtpModel, now: t0 }),
      (err) => err.code === 'OTP_INVALID_OR_EXPIRED'
    );
    await assert.rejects(
      () => consumeEmailOtp('sec@example.com', wrong, { config: cfg, EmailOtpModel, now: t0 }),
      (err) => err.code === 'OTP_INVALID_OR_EXPIRED'
    );
    await assert.rejects(
      () => consumeEmailOtp('sec@example.com', wrong, { config: cfg, EmailOtpModel, now: t0 }),
      (err) => err.code === 'OTP_MAX_ATTEMPTS' && err.statusCode === 429
    );
  });

  it('classifies Resend sandbox restriction, provider 429 rate limit, and generic rejection accurately', async () => {
    assert.equal(
      classifyResendError({
        statusCode: 403,
        name: 'validation_error',
        message: 'You can only send testing emails to your own email address.',
      }).code,
      'EMAIL_SANDBOX_RESTRICTED'
    );
    assert.equal(
      classifyResendError({ statusCode: 429, name: 'rate_limit_exceeded', message: 'Too many requests' }).code,
      'EMAIL_PROVIDER_RATE_LIMITED'
    );
    assert.equal(
      classifyResendError({ statusCode: 500, name: 'server_error', message: 'Internal failure' }).code,
      'EMAIL_DELIVERY_FAILED'
    );

    await assert.rejects(
      () =>
        sendOtpEmail(
          { to: 'other@example.com', code: '123456', expiryMinutes: 10 },
          {
            config: baseConfig('development'),
            resendClient: {
              emails: {
                send: async () => ({
                  error: {
                    statusCode: 403,
                    name: 'validation_error',
                    message: 'You can only send testing emails to your own email address.',
                  },
                }),
              },
            },
          }
        ),
      (err) => err.code === 'EMAIL_SANDBOX_RESTRICTED' && err.statusCode === 502
    );
  });
});
