import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

// Provide ephemeral test-only secrets before loading server modules so HTTP integration
// tests exercise full auth validation paths even when server/.env lacks auth secrets.
process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.CLIENT_ORIGIN =
  'http://localhost:5173,chrome-extension://dffcbapgnplmdaalbgegmljbjhcdehnf';

const { createApp } = await import('../src/app.js');
const {
  findOrCreateEmailUser,
  findOrCreateGoogleUser,
  issueSessionTokens,
  revokeSession,
  rotateRefreshSession,
} = await import('../src/services/authService.js');
const { sendOtpEmail } = await import('../src/services/emailService.js');
const { verifyGoogleAuthorizationCode } = await import('../src/services/googleAuthService.js');
const {
  consumeEmailOtp,
  createEmailOtpRecord,
  generateOtpCode,
  hashOtpCode,
  verifyOtpHash,
} = await import('../src/services/otpService.js');
const {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} = await import('../src/services/tokenService.js');
const { createRequireAuth } = await import('../src/middleware/auth.js');

function createTestConfig(overrides = {}) {
  return {
    accessTokenSecret: crypto.randomBytes(48).toString('base64url'),
    refreshTokenSecret: crypto.randomBytes(48).toString('base64url'),
    accessTokenTtlSeconds: 15 * 60,
    refreshTokenTtlSeconds: 30 * 24 * 60 * 60,
    googleClientId: 'test-client-id.apps.googleusercontent.com',
    googleClientSecret: 'test-google-client-secret',
    googleAllowedRedirectUris: ['https://abcdefghijklmnopabcdefghijklmnop.chromiumapp.org/google'],
    resendApiKey: 're_test_key_placeholder',
    emailFrom: 'Fillo <noreply@example.com>',
    otpExpiryMinutes: 10,
    otpResendCooldownSeconds: 60,
    otpMaxAttempts: 5,
    otpMaxPerHour: 5,
    ...overrides,
  };
}

function matchesFilter(doc, filter = {}) {
  for (const [key, value] of Object.entries(filter)) {
    if (key === '$or') {
      if (!value.some((sub) => matchesFilter(doc, sub))) {
        return false;
      }
      continue;
    }

    const docVal = doc[key];
    if (value && typeof value === 'object' && !(value instanceof Date) && !(value instanceof mongoose.Types.ObjectId)) {
      if ('$gt' in value && !(new Date(docVal).getTime() > new Date(value.$gt).getTime())) return false;
      if ('$gte' in value && !(new Date(docVal).getTime() >= new Date(value.$gte).getTime())) return false;
      if ('$lt' in value && !(docVal < value.$lt)) return false;
      continue;
    }

    if (value === null) {
      if (docVal !== null && docVal !== undefined) return false;
    } else if (String(docVal) !== String(value)) {
      return false;
    }
  }
  return true;
}

function applyUpdate(doc, update = {}) {
  if (update.$set) {
    Object.assign(doc, update.$set);
  }
  if (update.$inc) {
    for (const [key, amount] of Object.entries(update.$inc)) {
      doc[key] = (doc[key] || 0) + amount;
    }
  }
  doc.updatedAt = new Date();
  return doc;
}

function wrapDoc(store, data) {
  return Object.assign(data, {
    async save() {
      const idx = store.findIndex((item) => String(item._id) === String(this._id));
      if (idx >= 0) store[idx] = this;
      return this;
    },
    lean() {
      return Promise.resolve({ ...this });
    },
  });
}

function createFakeQuery(result) {
  return {
    sort() {
      return this;
    },
    select() {
      return this;
    },
    lean() {
      return Promise.resolve(result ? { ...result } : null);
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
}

function createInMemoryOtpModel() {
  const store = [];
  return {
    store,
    async countDocuments(filter) {
      return store.filter((doc) => matchesFilter(doc, filter)).length;
    },
    findOne(filter) {
      const matches = store
        .filter((doc) => matchesFilter(doc, filter))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return createFakeQuery(matches[0] || null);
    },
    async create(data) {
      const now = data.lastSentAt || new Date();
      const doc = wrapDoc(store, {
        _id: new mongoose.Types.ObjectId(),
        createdAt: now,
        updatedAt: now,
        ...data,
      });
      store.push(doc);
      return doc;
    },
    async updateMany(filter, update) {
      for (const doc of store) {
        if (matchesFilter(doc, filter)) applyUpdate(doc, update);
      }
    },
    async updateOne(filter, update) {
      const doc = store.find((item) => matchesFilter(item, filter));
      if (doc) applyUpdate(doc, update);
    },
    async findOneAndUpdate(filter, update) {
      const doc = store.find((item) => matchesFilter(item, filter));
      if (!doc) return null;
      applyUpdate(doc, update);
      return doc;
    },
    async deleteOne(filter) {
      const idx = store.findIndex((item) => matchesFilter(item, filter));
      if (idx >= 0) store.splice(idx, 1);
    },
  };
}

function createInMemoryUserModel() {
  const store = [];
  return {
    store,
    async findOne(filter) {
      return store.find((doc) => matchesFilter(doc, filter)) || null;
    },
    async findById(id) {
      return store.find((doc) => String(doc._id) === String(id)) || null;
    },
    async create(data) {
      if (store.some((u) => u.email === data.email)) {
        const err = new Error('Duplicate email');
        err.code = 11000;
        throw err;
      }
      if (data.googleSub && store.some((u) => u.googleSub === data.googleSub)) {
        const err = new Error('Duplicate googleSub');
        err.code = 11000;
        throw err;
      }
      const now = new Date();
      const doc = wrapDoc(store, {
        _id: new mongoose.Types.ObjectId(),
        createdAt: now,
        updatedAt: now,
        emailVerified: false,
        providers: [],
        status: 'active',
        lastLoginAt: null,
        ...data,
      });
      store.push(doc);
      return doc;
    },
  };
}

function createInMemorySessionModel() {
  const store = [];
  return {
    store,
    findOne(filter) {
      const doc = store.find((item) => matchesFilter(item, filter)) || null;
      return createFakeQuery(doc);
    },
    async create(data) {
      const now = new Date();
      const doc = wrapDoc(store, {
        _id: new mongoose.Types.ObjectId(),
        createdAt: now,
        updatedAt: now,
        ...data,
      });
      store.push(doc);
      return doc;
    },
    async updateOne(filter, update) {
      const doc = store.find((item) => matchesFilter(item, filter));
      if (doc) applyUpdate(doc, update);
    },
    async findOneAndUpdate(filter, update) {
      const doc = store.find((item) => matchesFilter(item, filter));
      if (!doc) return null;
      applyUpdate(doc, update);
      return doc;
    },
  };
}

describe('Token service', () => {
  it('signs and verifies short-lived access tokens and rejects wrong secrets or expiry', () => {
    const config = createTestConfig();
    const otherConfig = createTestConfig();
    const userId = new mongoose.Types.ObjectId().toString();
    const sessionId = new mongoose.Types.ObjectId().toString();

    const { accessToken, expiresIn } = signAccessToken({ userId, sessionId }, config);
    assert.equal(expiresIn, 900);

    const decoded = verifyAccessToken(accessToken, config);
    assert.equal(decoded.userId, userId);
    assert.equal(decoded.sessionId, sessionId);

    assert.throws(() => verifyAccessToken(accessToken, otherConfig), {
      code: 'INVALID_ACCESS_TOKEN',
    });

    const expiredConfig = createTestConfig({
      accessTokenSecret: config.accessTokenSecret,
      accessTokenTtlSeconds: -10,
    });
    const expiredToken = signAccessToken({ userId, sessionId }, expiredConfig).accessToken;
    assert.throws(() => verifyAccessToken(expiredToken, config), {
      code: 'ACCESS_TOKEN_EXPIRED',
    });
  });

  it('hashes refresh tokens deterministically without storing plaintext', () => {
    const config = createTestConfig();
    const raw = generateRefreshToken();
    const hash1 = hashRefreshToken(raw, config);
    const hash2 = hashRefreshToken(raw, config);

    assert.notEqual(hash1, raw);
    assert.equal(hash1, hash2);
    assert.equal(hash1.length, 64);
  });
});

describe('Email OTP service', () => {
  it('generates 6-digit OTPs, stores hashes only, and validates using timing-safe compare', async () => {
    const config = createTestConfig();
    const EmailOtpModel = createInMemoryOtpModel();
    const code = generateOtpCode();
    assert.match(code, /^\d{6}$/);

    const hashA = hashOtpCode('User@Example.com', code, config);
    const hashB = hashOtpCode('user@example.com', code, config);
    assert.equal(verifyOtpHash(hashA, hashB), true);
    assert.equal(verifyOtpHash(hashA, hashOtpCode('user@example.com', '000000', config)), false);

    const now = new Date('2026-12-24T00:00:00.000Z');
    const created = await createEmailOtpRecord('user@example.com', {
      config,
      EmailOtpModel,
      now,
    });
    assert.notEqual(EmailOtpModel.store[0].codeHash, created.code);

    const consumed = await consumeEmailOtp('user@example.com', created.code, {
      config,
      EmailOtpModel,
      now: new Date(now.getTime() + 5000),
    });
    assert.equal(consumed, true);

    // Reused OTP must fail.
    await assert.rejects(
      () =>
        consumeEmailOtp('user@example.com', created.code, {
          config,
          EmailOtpModel,
          now: new Date(now.getTime() + 6000),
        }),
      { code: 'OTP_INVALID_OR_EXPIRED' }
    );
  });

  it('rejects incorrect OTPs and locks after maxAttempts', async () => {
    const config = createTestConfig({ otpMaxAttempts: 3 });
    const EmailOtpModel = createInMemoryOtpModel();
    const now = new Date('2026-12-24T00:00:00.000Z');
    const created = await createEmailOtpRecord('limit@example.com', {
      config,
      EmailOtpModel,
      now,
    });
    const wrongCode = created.code === '000000' ? '111111' : '000000';

    await assert.rejects(
      () => consumeEmailOtp('limit@example.com', wrongCode, { config, EmailOtpModel, now }),
      { code: 'OTP_INVALID_OR_EXPIRED' }
    );
    await assert.rejects(
      () => consumeEmailOtp('limit@example.com', wrongCode, { config, EmailOtpModel, now }),
      { code: 'OTP_INVALID_OR_EXPIRED' }
    );
    await assert.rejects(
      () => consumeEmailOtp('limit@example.com', wrongCode, { config, EmailOtpModel, now }),
      { code: 'OTP_MAX_ATTEMPTS' }
    );

    // Even the correct code must fail once locked/consumed.
    await assert.rejects(
      () => consumeEmailOtp('limit@example.com', created.code, { config, EmailOtpModel, now }),
      { code: 'OTP_INVALID_OR_EXPIRED' }
    );
  });

  it('rejects expired OTPs, enforces resend cooldown, and enforces hourly cap', async () => {
    const config = createTestConfig({
      otpExpiryMinutes: 5,
      otpResendCooldownSeconds: 60,
      otpMaxPerHour: 2,
    });
    const EmailOtpModel = createInMemoryOtpModel();
    const t0 = new Date('2026-12-24T00:00:00.000Z');

    const first = await createEmailOtpRecord('cool@example.com', {
      config,
      EmailOtpModel,
      now: t0,
    });

    // Cooldown violation
    await assert.rejects(
      () =>
        createEmailOtpRecord('cool@example.com', {
          config,
          EmailOtpModel,
          now: new Date(t0.getTime() + 15_000),
        }),
      { code: 'OTP_COOLDOWN' }
    );

    // Expired OTP
    await assert.rejects(
      () =>
        consumeEmailOtp('cool@example.com', first.code, {
          config,
          EmailOtpModel,
          now: new Date(t0.getTime() + 6 * 60 * 1000),
        }),
      { code: 'OTP_INVALID_OR_EXPIRED' }
    );

    // Second request after cooldown succeeds
    await createEmailOtpRecord('cool@example.com', {
      config,
      EmailOtpModel,
      now: new Date(t0.getTime() + 90_000),
    });

    // Third request within the hour hits hourly limit
    await assert.rejects(
      () =>
        createEmailOtpRecord('cool@example.com', {
          config,
          EmailOtpModel,
          now: new Date(t0.getTime() + 180_000),
        }),
      { code: 'OTP_HOURLY_LIMIT' }
    );
  });
});

describe('Resend email service', () => {
  it('returns 503 when Resend credentials are missing (never fakes delivery)', async () => {
    const config = createTestConfig({ resendApiKey: '', emailFrom: '' });
    await assert.rejects(
      () => sendOtpEmail({ to: 'a@example.com', code: '123456', expiryMinutes: 10 }, { config }),
      { statusCode: 503, code: 'EMAIL_SERVICE_NOT_CONFIGURED' }
    );
  });

  it('delivers via Resend client and surfaces provider errors safely', async () => {
    const config = createTestConfig();
    const sent = [];
    const okClient = {
      emails: {
        async send(payload) {
          sent.push(payload);
          return { data: { id: 'msg_123' }, error: null };
        },
      },
    };
    const res = await sendOtpEmail(
      { to: 'a@example.com', code: '654321', expiryMinutes: 10 },
      { config, resendClient: okClient }
    );
    assert.equal(res.delivered, true);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'a@example.com');

    const failClient = {
      emails: {
        async send() {
          return { data: null, error: { message: 'Provider error' } };
        },
      },
    };
    await assert.rejects(
      () =>
        sendOtpEmail(
          { to: 'a@example.com', code: '654321', expiryMinutes: 10 },
          { config, resendClient: failClient }
        ),
      { statusCode: 502, code: 'EMAIL_DELIVERY_FAILED' }
    );
  });
});

describe('Google OAuth verification', () => {
  it('rejects unconfigured Google OAuth and disallowed redirect URIs', async () => {
    const emptyConfig = createTestConfig({ googleClientId: '', googleClientSecret: '' });
    await assert.rejects(
      () =>
        verifyGoogleAuthorizationCode(
          { code: 'code', codeVerifier: 'a'.repeat(43), redirectUri: 'https://x.chromiumapp.org/google' },
          { config: emptyConfig }
        ),
      { statusCode: 503, code: 'GOOGLE_AUTH_NOT_CONFIGURED' }
    );

    const config = createTestConfig();
    await assert.rejects(
      () =>
        verifyGoogleAuthorizationCode(
          {
            code: 'valid-code-12345',
            codeVerifier: 'a'.repeat(43),
            redirectUri: 'https://evil.example/callback',
          },
          { config }
        ),
      { statusCode: 400, code: 'INVALID_REDIRECT_URI' }
    );
  });

  it('validates Google ID token claims, verified email, and expiration', async () => {
    const config = createTestConfig();
    const redirectUri = config.googleAllowedRedirectUris[0];
    const futureExp = Math.floor(Date.now() / 1000) + 3600;

    const makeClient = (payload) => ({
      async getToken() {
        return { tokens: { id_token: 'mock-id-token' } };
      },
      async verifyIdToken() {
        return { getPayload: () => payload };
      },
    });

    const verified = await verifyGoogleAuthorizationCode(
      { code: 'valid-code-12345', codeVerifier: 'a'.repeat(43), redirectUri },
      {
        config,
        oauthClient: makeClient({
          iss: 'https://accounts.google.com',
          aud: config.googleClientId,
          sub: 'google-sub-123',
          email: 'User@Gmail.com',
          email_verified: true,
          exp: futureExp,
        }),
      }
    );
    assert.deepEqual(verified, {
      googleSub: 'google-sub-123',
      email: 'user@gmail.com',
      emailVerified: true,
    });

    await assert.rejects(
      () =>
        verifyGoogleAuthorizationCode(
          { code: 'valid-code-12345', codeVerifier: 'a'.repeat(43), redirectUri },
          {
            config,
            oauthClient: makeClient({
              iss: 'https://accounts.google.com',
              aud: config.googleClientId,
              sub: 'google-sub-123',
              email: 'user@gmail.com',
              email_verified: false,
              exp: futureExp,
            }),
          }
        ),
      { statusCode: 403, code: 'GOOGLE_EMAIL_NOT_VERIFIED' }
    );

    await assert.rejects(
      () =>
        verifyGoogleAuthorizationCode(
          { code: 'valid-code-12345', codeVerifier: 'a'.repeat(43), redirectUri },
          {
            config,
            oauthClient: makeClient({
              iss: 'https://accounts.google.com',
              aud: 'wrong-audience',
              sub: 'google-sub-123',
              email: 'user@gmail.com',
              email_verified: true,
              exp: futureExp,
            }),
          }
        ),
      { statusCode: 401, code: 'GOOGLE_ID_TOKEN_CLAIMS_INVALID' }
    );

    await assert.rejects(
      () =>
        verifyGoogleAuthorizationCode(
          { code: 'valid-code-12345', codeVerifier: 'a'.repeat(43), redirectUri },
          {
            config,
            oauthClient: makeClient({
              iss: 'https://accounts.google.com',
              aud: config.googleClientId,
              sub: 'google-sub-123',
              email: 'user@gmail.com',
              email_verified: true,
              exp: Math.floor(Date.now() / 1000) - 60,
            }),
          }
        ),
      { statusCode: 401, code: 'GOOGLE_ID_TOKEN_EXPIRED' }
    );

    await assert.rejects(
      () =>
        verifyGoogleAuthorizationCode(
          { code: 'valid-code-12345', codeVerifier: 'a'.repeat(43), redirectUri },
          {
            config,
            oauthClient: {
              async getToken() {
                return { tokens: { id_token: 'bad-token' } };
              },
              async verifyIdToken() {
                throw new Error('Invalid signature');
              },
            },
          }
        ),
      { statusCode: 401, code: 'GOOGLE_ID_TOKEN_INVALID' }
    );
  });
});

describe('User registration, linking, session rotation & revocation', () => {
  it('registers new email users, logs in existing users, and safely links Google', async () => {
    const UserModel = createInMemoryUserModel();
    const created = await findOrCreateEmailUser('jane@example.com', { UserModel });
    assert.equal(created.email, 'jane@example.com');
    assert.deepEqual(created.providers, ['email']);
    assert.equal(UserModel.store.length, 1);

    // Second email login reuses same user
    const repeat = await findOrCreateEmailUser('jane@example.com', { UserModel });
    assert.equal(String(repeat._id), String(created._id));
    assert.equal(UserModel.store.length, 1);

    // Verified email user links Google safely without duplicating user
    const linked = await findOrCreateGoogleUser(
      { googleSub: 'sub-jane', email: 'jane@example.com', emailVerified: true },
      { UserModel }
    );
    assert.equal(String(linked._id), String(created._id));
    assert.equal(linked.googleSub, 'sub-jane');
    assert.deepEqual(linked.providers, ['email', 'google']);
    assert.equal(UserModel.store.length, 1);

    // Conflicting Google sub must be rejected
    await assert.rejects(
      () =>
        findOrCreateGoogleUser(
          { googleSub: 'sub-other', email: 'jane@example.com', emailVerified: true },
          { UserModel }
        ),
      { statusCode: 409, code: 'GOOGLE_ACCOUNT_CONFLICT' }
    );

    // Unverified existing email refuses auto-linking
    await UserModel.create({
      email: 'unverified@example.com',
      emailVerified: false,
      providers: ['email'],
      status: 'active',
    });
    await assert.rejects(
      () =>
        findOrCreateGoogleUser(
          { googleSub: 'sub-unv', email: 'unverified@example.com', emailVerified: true },
          { UserModel }
        ),
      { statusCode: 409, code: 'ACCOUNT_LINK_VERIFICATION_REQUIRED' }
    );
  });

  it('rotates refresh tokens, detects replay reuse, and revokes on logout', async () => {
    const config = createTestConfig();
    const UserModel = createInMemoryUserModel();
    const SessionModel = createInMemorySessionModel();
    const originalReadyState = mongoose.connection.readyState;

    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });

    try {
      const user = await findOrCreateEmailUser('session@example.com', { UserModel });
      const initial = await issueSessionTokens(user, { config, SessionModel });

      // Stored hash must not equal plaintext token
      assert.notEqual(SessionModel.store[0].refreshTokenHash, initial.refreshToken);

      // Rotate refresh token
      const rotated = await rotateRefreshSession(initial.refreshToken, {
        config,
        UserModel,
        SessionModel,
      });
      assert.notEqual(rotated.refreshToken, initial.refreshToken);

      // Replaying old refresh token revokes the session!
      await assert.rejects(
        () =>
          rotateRefreshSession(initial.refreshToken, {
            config,
            UserModel,
            SessionModel,
          }),
        { statusCode: 401, code: 'REFRESH_TOKEN_REUSED' }
      );

      // Now even the newer token is rejected because the session is revoked.
      await assert.rejects(
        () =>
          rotateRefreshSession(rotated.refreshToken, {
            config,
            UserModel,
            SessionModel,
          }),
        { statusCode: 401, code: 'SESSION_REVOKED' }
      );

      // Logout revokes a fresh session
      const fresh = await issueSessionTokens(user, { config, SessionModel });
      await revokeSession({ refreshToken: fresh.refreshToken }, { config, SessionModel });
      await assert.rejects(
        () =>
          rotateRefreshSession(fresh.refreshToken, {
            config,
            UserModel,
            SessionModel,
          }),
        { statusCode: 401, code: 'SESSION_REVOKED' }
      );

      // Protected middleware accepts active session and rejects revoked session
      const active = await issueSessionTokens(user, { config, SessionModel });
      const requireAuth = createRequireAuth({ config, SessionModel, UserModel });

      let nextErr = null;
      const req = { headers: { authorization: `Bearer ${active.accessToken}` } };
      await requireAuth(req, {}, (err) => {
        nextErr = err || null;
      });
      assert.equal(nextErr, null);
      assert.equal(req.auth.userId, String(user._id));

      await revokeSession({ sessionId: req.auth.sessionId }, { config, SessionModel });
      let revokedErr = null;
      await requireAuth(req, {}, (err) => {
        revokedErr = err || null;
      });
      assert.equal(revokedErr?.statusCode, 401);
      assert.equal(revokedErr?.code, 'SESSION_INVALID');
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: originalReadyState,
        configurable: true,
      });
    }
  });
});

describe('HTTP auth API validation & protection', () => {
  it('enforces auth, strict request validation, and email OTP rate limiting', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });
    const { port } = server.address();
    const base = `http://localhost:${port}`;

    try {
      // Protected route rejects unauthenticated access
      const meUnauth = await fetch(`${base}/api/auth/me`);
      assert.equal(meUnauth.status, 401);

      const meBad = await fetch(`${base}/api/auth/me`, {
        headers: { Authorization: 'Bearer not-a-valid-jwt' },
      });
      assert.equal(meBad.status, 401);

      // Google auth rejects client-supplied identity fields via strict Zod schema
      const googleInjected = await fetch(`${base}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: 'valid-code-12345',
          codeVerifier: 'a'.repeat(43),
          redirectUri: 'https://test.chromiumapp.org/google',
          email: 'spoofed@example.com',
        }),
      });
      assert.equal(googleInjected.status, 400);

      // Invalid email & OTP formats
      const badEmail = await fetch(`${base}/api/auth/email/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      });
      assert.equal(badEmail.status, 400);

      const badOtp = await fetch(`${base}/api/auth/email/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'user@example.com', otp: '12ab' }),
      });
      assert.equal(badOtp.status, 400);

      const badRefresh = await fetch(`${base}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: 'short' }),
      });
      assert.equal(badRefresh.status, 400);

      // Email OTP limiter triggers 429 on repeated sends for same email
      const statuses = [];
      for (let i = 0; i < 6; i += 1) {
        const res = await fetch(`${base}/api/auth/email/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'ratelimit-test@example.com' }),
        });
        statuses.push(res.status);
      }
      assert.equal(statuses[5], 429);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('allows configured extension & localhost origins and handles OPTIONS preflight', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });
    const { port } = server.address();
    const base = `http://localhost:${port}`;
    const extOrigin = 'chrome-extension://dffcbapgnplmdaalbgegmljbjhcdehnf';
    const devOrigin = 'http://localhost:5173';
    const badOrigin = 'https://unauthorized.example';

    try {
      // OPTIONS preflight succeeds for the Autofy Chrome extension origin
      const preflight = await fetch(`${base}/api/auth/email/send-otp`, {
        method: 'OPTIONS',
        headers: {
          Origin: extOrigin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type, Authorization',
        },
      });
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get('access-control-allow-origin'), extOrigin);
      const allowMethods = preflight.headers.get('access-control-allow-methods') || '';
      assert.match(allowMethods, /POST/);
      assert.match(allowMethods, /OPTIONS/);
      const allowHeaders = preflight.headers.get('access-control-allow-headers') || '';
      assert.match(allowHeaders, /Content-Type/i);
      assert.match(allowHeaders, /Authorization/i);

      // Actual request from extension origin passes CORS (not blocked with 403)
      const extReq = await fetch(`${base}/api/health`, {
        headers: { Origin: extOrigin },
      });
      assert.equal(extReq.status, 200);
      assert.equal(extReq.headers.get('access-control-allow-origin'), extOrigin);

      // Localhost dev origin still passes CORS
      const devReq = await fetch(`${base}/api/health`, {
        headers: { Origin: devOrigin },
      });
      assert.equal(devReq.status, 200);
      assert.equal(devReq.headers.get('access-control-allow-origin'), devOrigin);

      // Unauthorized origin is rejected with 403
      const blockedReq = await fetch(`${base}/api/health`, {
        headers: { Origin: badOrigin },
      });
      assert.equal(blockedReq.status, 403);
      assert.equal(blockedReq.headers.get('access-control-allow-origin'), null);
      const blockedBody = await blockedReq.json();
      assert.equal(blockedBody.error, 'Origin is not allowed by CORS policy.');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
