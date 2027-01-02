import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import http from 'node:http';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const {
  applicationAnswerLimiter,
  applicationEmailGenerateLimiter,
  applicationEmailSendLimiter,
} = await import('../src/middleware/rateLimiter.js');
const {
  __resetEmailSendIdempotencyForTests,
  sendGmailEmail,
  verifyEmailSendStatus,
} = await import('../src/services/applicationEmailService.js');
const { validateBody } = await import('../src/middleware/validate.js');
const {
  sendGmailEmailSchema,
  verifyGmailSendSchema,
} = await import('../src/validators/applicationEmailValidators.js');
const { errorHandler } = await import('../src/middleware/errorHandler.js');

describe('Auto Email bulk rate limits & persisted delivery verification (Backend)', () => {
  it('allows 81 /gmail-send requests without hitting applicationAnswerLimiter and isolates limiters per feature', async () => {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.auth = { userId: '507f1f77bcf86cd799439099' };
      next();
    });

    app.post('/api/application-answers/generate', applicationAnswerLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.post('/api/application-emails/generate', applicationEmailGenerateLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.post(
      '/api/application-emails/gmail-send',
      applicationEmailSendLimiter,
      validateBody(sendGmailEmailSchema),
      (_req, res) => res.status(200).json({ ok: true })
    );
    app.post(
      '/api/application-emails/gmail-verify',
      applicationEmailSendLimiter,
      validateBody(verifyGmailSendSchema),
      (_req, res) => res.status(200).json({ ok: true })
    );
    app.use(errorHandler);

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    try {
      // Exhaust applicationAnswerLimiter (15/15m) on Fill Application AI answers first!
      let aiAnswer429Msg = '';
      for (let i = 1; i <= 16; i += 1) {
        const res = await fetch(`http://127.0.0.1:${port}/api/application-answers/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (res.status === 429) {
          const data = await res.json();
          aiAnswer429Msg = data.error;
        }
      }
      assert.match(aiAnswer429Msg, /Too many AI answer requests/i);

      // Even AFTER applicationAnswerLimiter is exhausted, all 81 Auto Email sends MUST succeed (not 429)!
      const sendStatuses = [];
      for (let i = 1; i <= 81; i += 1) {
        const res = await fetch(`http://127.0.0.1:${port}/api/application-emails/gmail-send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientEmail: `hr${i}@company${i}.com`,
            subject: 'Application',
            body: 'I am excited to apply.',
            attachResume: true,
            idempotencyKey: `idem_bulk_${i}_key`,
          }),
        });
        sendStatuses.push(res.status);
      }
      assert.equal(sendStatuses.filter((s) => s === 429).length, 0);
      assert.equal(sendStatuses.every((s) => s === 200), true);

      // Auto Email /generate also uses its own limiter (60/15m), NOT applicationAnswerLimiter!
      const genRes = await fetch(`http://127.0.0.1:${port}/api/application-emails/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      assert.equal(genRes.status, 200);
    } finally {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('forwards Gmail Retry-After header on HTTP 429 responses', async () => {
    __resetEmailSendIdempotencyForTests();
    const prevReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      const ResumeModel = { findOne: () => ({ select: () => ({ lean: async () => null }) }) };
      const SendRecordModel = {
        findOne: () => ({ lean: async () => null }),
        create: async () => ({}),
        updateOne: async () => ({}),
        deleteOne: async () => ({}),
      };
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: '507f1f77bcf86cd799439088',
              recipientEmail: 'hr@acme.com',
              subject: 'Hello',
              body: 'I am excited to apply.',
              gmailAccessToken: 'ya29.mock_token_1234567890',
              attachResume: false,
              idempotencyKey: 'idem_429_retry_after',
            },
            {
              ResumeModel,
              SendRecordModel,
              fetchImpl: async () => ({
                ok: false,
                status: 429,
                headers: { get: (k) => (k.toLowerCase() === 'retry-after' ? '7' : null) },
              }),
            }
          ),
        (err) => {
          assert.equal(err.statusCode, 429);
          assert.equal(err.code, 'GMAIL_RATE_LIMITED');
          assert.equal(err.retryAfterSeconds, 7);
          return true;
        }
      );
    } finally {
      if (prevReady) Object.defineProperty(mongoose.connection, 'readyState', prevReady);
      else delete mongoose.connection.readyState;
    }
  });

  it('verifies persisted EmailSendRecord statuses safely and reports gmailReadScopeAvailable: false', async () => {
    const prevReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      const docs = [
        {
          userId: 'u_1',
          idempotencyKey: 'key_sent_001',
          status: 'sent',
          messageId: 'msg_abc',
          threadId: 'thr_abc',
          attachedResume: true,
          fileName: 'Resume.pdf',
          sentAt: new Date('2027-01-01T10:00:00Z'),
        },
        {
          userId: 'u_1',
          idempotencyKey: 'key_inflight_002',
          status: 'in_flight',
          expiresAt: new Date(Date.now() + 60_000),
        },
      ];
      const SendRecordModel = {
        find: (filter) => ({
          lean: async () =>
            docs.filter(
              (d) => d.userId === filter.userId && filter.idempotencyKey.$in.includes(d.idempotencyKey)
            ),
        }),
      };

      const res = await verifyEmailSendStatus(
        {
          userId: 'u_1',
          idempotencyKeys: ['key_sent_001', 'key_inflight_002', 'key_missing_003'],
        },
        { SendRecordModel }
      );

      assert.equal(res.gmailReadScopeAvailable, false);
      assert.equal(res.statuses.key_sent_001.status, 'sent');
      assert.equal(res.statuses.key_sent_001.messageId, 'msg_abc');
      assert.equal(res.statuses.key_inflight_002.status, 'in_flight');
      assert.equal(res.statuses.key_missing_003.status, 'not_found');
    } finally {
      if (prevReady) Object.defineProperty(mongoose.connection, 'readyState', prevReady);
      else delete mongoose.connection.readyState;
    }
  });
});
