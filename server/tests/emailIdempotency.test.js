import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const {
  __resetEmailSendIdempotencyForTests,
  sendGmailEmail,
} = await import('../src/services/applicationEmailService.js');

function createInMemorySendRecordModel() {
  const rows = [];
  return {
    rows,
    findOne: (filter) => ({
      lean: async () =>
        rows.find(
          (r) => String(r.userId) === String(filter.userId) && r.idempotencyKey === filter.idempotencyKey
        ) || null,
    }),
    create: async (doc) => {
      const dup = rows.find(
        (r) => String(r.userId) === String(doc.userId) && r.idempotencyKey === doc.idempotencyKey
      );
      if (dup) {
        const err = new Error('Duplicate key');
        err.code = 11000;
        throw err;
      }
      rows.push({ ...doc });
      return doc;
    },
    updateOne: async (filter, update) => {
      const row = rows.find(
        (r) => String(r.userId) === String(filter.userId) && r.idempotencyKey === filter.idempotencyKey
      );
      if (row && update.$set) Object.assign(row, update.$set);
      return { modifiedCount: row ? 1 : 0 };
    },
    deleteOne: async (filter) => {
      const idx = rows.findIndex(
        (r) =>
          String(r.userId) === String(filter.userId) &&
          r.idempotencyKey === filter.idempotencyKey &&
          (!filter.status || r.status === filter.status)
      );
      if (idx !== -1) rows.splice(idx, 1);
      return { deletedCount: idx !== -1 ? 1 : 0 };
    },
  };
}

describe('Persistent MongoDB Email Send Idempotency', () => {
  beforeEach(() => {
    __resetEmailSendIdempotencyForTests();
  });

  it('prevents duplicate Gmail sends across restarts using EmailSendRecord and keeps ambiguous timeouts safe', async () => {
    const origReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      const SendRecordModel = createInMemorySendRecordModel();
      const ResumeModel = { findOne: () => ({ select: () => ({ lean: async () => null }) }) };
      let gmailCalls = 0;

      const fetchOk = async () => {
        gmailCalls += 1;
        return {
          ok: true,
          status: 200,
          json: async () => ({ id: 'msg_101', threadId: 'thr_101' }),
        };
      };

      const first = await sendGmailEmail(
        {
          userId: 'user_a',
          recipientEmail: 'hr@acme.com',
          subject: 'Application',
          body: 'Hello team',
          gmailAccessToken: 'tok_short',
          attachResume: false,
          idempotencyKey: 'idem_key_1',
        },
        { ResumeModel, SendRecordModel, fetchImpl: fetchOk }
      );
      assert.equal(first.sent, true);
      assert.equal(first.messageId, 'msg_101');
      assert.equal(gmailCalls, 1);

      // Simulate backend restart by clearing process-local map.
      __resetEmailSendIdempotencyForTests();

      const retry = await sendGmailEmail(
        {
          userId: 'user_a',
          recipientEmail: 'hr@acme.com',
          subject: 'Application',
          body: 'Hello team',
          gmailAccessToken: 'tok_short',
          attachResume: false,
          idempotencyKey: 'idem_key_1',
        },
        { ResumeModel, SendRecordModel, fetchImpl: fetchOk }
      );
      assert.equal(retry.sent, true);
      assert.equal(retry.duplicatePrevented, true);
      assert.equal(retry.messageId, 'msg_101');
      assert.equal(gmailCalls, 1); // Zero duplicate Gmail POST!

      // Timeout (ambiguous delivery) keeps in_flight lease so blind immediate retry is rejected.
      const fetchTimeout = async () => {
        const err = new Error('Timed out');
        err.name = 'AbortError';
        throw err;
      };
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: 'user_a',
              recipientEmail: 'hr@beta.com',
              subject: 'Application',
              body: 'Hello beta',
              gmailAccessToken: 'tok_short',
              attachResume: false,
              idempotencyKey: 'idem_timeout',
            },
            { ResumeModel, SendRecordModel, fetchImpl: fetchTimeout }
          ),
        (err) => err.code === 'GMAIL_TIMEOUT'
      );
      assert.equal(
        SendRecordModel.rows.find((r) => r.idempotencyKey === 'idem_timeout')?.status,
        'in_flight'
      );
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: 'user_a',
              recipientEmail: 'hr@beta.com',
              subject: 'Application',
              body: 'Hello beta',
              gmailAccessToken: 'tok_short',
              attachResume: false,
              idempotencyKey: 'idem_timeout',
            },
            { ResumeModel, SendRecordModel, fetchImpl: fetchOk }
          ),
        (err) => err.code === 'DUPLICATE_SEND_IN_PROGRESS'
      );
    } finally {
      if (origReady) Object.defineProperty(mongoose.connection, 'readyState', origReady);
      else delete mongoose.connection.readyState;
    }
  });
});
