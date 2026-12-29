import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  MAX_AUTO_EMAIL_RECIPIENTS,
  executeBulkEmailSend,
  extractContactEmails,
  findInvalidEmailInputs,
  formatBatchSummary,
  formatPrimarySendLabel,
  isValidEmailAddress,
  loadAutoEmailState,
  partitionSendStatuses,
  resolveRecipientList,
  sanitizePersistedAutoEmailState,
  saveAutoEmailState,
} from '../src/popup/utils/emailHelpers.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function createMemoryStorage() {
  const store = new Map();
  return {
    async get(key) {
      return store.has(key) ? { [key]: store.get(key) } : {};
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) {
        store.set(k, v);
      }
    },
    async remove(key) {
      store.delete(key);
    },
    raw() {
      return store;
    },
  };
}

describe('Auto Email helpers — validation, extraction, deduplication & labels', () => {
  it('extracts valid contact emails prioritized by hiring role and filters noreply addresses', () => {
    const sample =
      'Reach out to alice@company.com or hr@company.com (ignore noreply@company.com and bad@icon.png).';
    assert.deepEqual(extractContactEmails(sample), ['hr@company.com', 'alice@company.com']);
    assert.equal(isValidEmailAddress('hr@company.com'), true);
    assert.equal(isValidEmailAddress('not-an-email'), false);
  });

  it('flags invalid recipient addresses clearly without silently skipping them', () => {
    assert.deepEqual(
      findInvalidEmailInputs(['good@acme.com', '', 'bad-addr', '  BAD-ADDR  ', 'missing@']),
      ['bad-addr', 'missing@']
    );
    assert.deepEqual(findInvalidEmailInputs(['', '   ', 'ok@acme.com']), []);
  });

  it('prioritizes manually entered emails over auto-detected emails and deduplicates', () => {
    assert.deepEqual(
      resolveRecipientList({
        manualEmails: ['Manual@Company.com', 'manual@company.com', ''],
        selectedDetectedEmails: ['hr@company.com'],
      }),
      ['manual@company.com']
    );

    assert.deepEqual(
      resolveRecipientList({
        manualEmails: [],
        selectedDetectedEmails: ['hr@company.com', 'talent@company.com', 'HR@company.com'],
      }),
      ['hr@company.com', 'talent@company.com']
    );
  });

  it('formats single/multiple send labels, progress labels, and batch summaries accurately', () => {
    assert.equal(
      formatPrimarySendLabel({ totalRecipients: 1, pendingCount: 1, busyProgress: null }),
      'Send Email'
    );
    assert.equal(
      formatPrimarySendLabel({ totalRecipients: 10, pendingCount: 10, busyProgress: null }),
      'Send Emails'
    );
    assert.equal(
      formatPrimarySendLabel({
        totalRecipients: 10,
        pendingCount: 10,
        busyProgress: { current: 3, total: 10 },
      }),
      'Sending 3 of 10'
    );
    assert.equal(
      formatPrimarySendLabel({ totalRecipients: 1, pendingCount: 0, busyProgress: null }),
      'Email Sent'
    );
    assert.equal(
      formatPrimarySendLabel({ totalRecipients: 3, pendingCount: 0, busyProgress: null }),
      'Emails Sent'
    );
    assert.equal(formatBatchSummary({ sentCount: 8, failedCount: 2 }), '8 sent · 2 failed');
    assert.equal(formatBatchSummary({ sentCount: 10, failedCount: 0 }), '10 sent');
    assert.equal(formatBatchSummary({ sentCount: 0, failedCount: 2 }), '2 failed');
  });
});

describe('Auto Email bulk sender — individual sends, progress, retries & safety', () => {
  it('sends 10 separate individual emails with identical idempotency tracking and live progress', async () => {
    const recipients = Array.from(
      { length: MAX_AUTO_EMAIL_RECIPIENTS },
      (_, idx) => `recruiter${idx + 1}@company${idx + 1}.com`
    );
    const sentCalls = [];
    const progressEvents = [];
    const sleepCalls = [];

    const result = await executeBulkEmailSend({
      recipients,
      delayMs: 50,
      sleep: async (ms) => {
        sleepCalls.push(ms);
      },
      onProgress: (p) => progressEvents.push(`${p.current}/${p.total}:${p.email}`),
      sendOne: async ({ email, idempotencyKey }) => {
        sentCalls.push({ email, idempotencyKey });
        return {
          ok: true,
          data: {
            sent: true,
            messageId: `msg_${sentCalls.length}`,
            attachedResume: true,
            fileName: 'Resume.pdf',
          },
        };
      },
    });

    assert.equal(sentCalls.length, 10);
    assert.equal(new Set(sentCalls.map((c) => c.email)).size, 10);
    assert.equal(new Set(sentCalls.map((c) => c.idempotencyKey)).size, 10);
    assert.equal(sleepCalls.length, 9);
    assert.equal(progressEvents[0], '1/10:recruiter1@company1.com');
    assert.equal(progressEvents[9], '10/10:recruiter10@company10.com');
    assert.equal(result.targetedCount, 10);
    assert.equal(result.attemptedCount, 10);

    const part = partitionSendStatuses(recipients, result.statuses);
    assert.equal(part.sent.length, 10);
    assert.equal(part.failed.length, 0);
    assert.equal(part.pending.length, 0);
  });

  it('handles partial batch failure (8 sent · 2 failed) and retries ONLY failed recipients without resending sent ones', async () => {
    const recipients = Array.from({ length: 10 }, (_, idx) => `hr${idx + 1}@corp.com`);
    const firstPassCalls = [];

    const firstPass = await executeBulkEmailSend({
      recipients,
      delayMs: 0,
      sendOne: async ({ email }) => {
        firstPassCalls.push(email);
        if (email === 'hr4@corp.com') {
          return { ok: false, status: 502, error: 'Temporary Gmail error' };
        }
        if (email === 'hr9@corp.com') {
          return { ok: true, data: { sent: true } }; // missing messageId must NOT count as sent!
        }
        return {
          ok: true,
          data: { sent: true, messageId: `msg_${email}` },
        };
      },
    });

    assert.equal(firstPassCalls.length, 10);
    const firstPartition = partitionSendStatuses(recipients, firstPass.statuses);
    assert.equal(firstPartition.sent.length, 8);
    assert.equal(firstPartition.failed.length, 2);
    assert.equal(
      formatBatchSummary({
        sentCount: firstPartition.sent.length,
        failedCount: firstPartition.failed.length,
      }),
      '8 sent · 2 failed'
    );
    assert.deepEqual(
      firstPartition.failed.map((f) => f.email),
      ['hr4@corp.com', 'hr9@corp.com']
    );

    // Retry only failed (and even if caller accidentally passes all 10, already-sent MUST be skipped).
    const retryCalls = [];
    const retryPass = await executeBulkEmailSend({
      recipients,
      statusByEmail: firstPass.statuses,
      sendKeysByEmail: firstPass.sendKeys,
      delayMs: 0,
      sendOne: async ({ email }) => {
        retryCalls.push(email);
        return {
          ok: true,
          data: { sent: true, messageId: `retry_${email}` },
        };
      },
    });

    assert.deepEqual(retryCalls, ['hr4@corp.com', 'hr9@corp.com']);
    const retryPartition = partitionSendStatuses(recipients, retryPass.statuses);
    assert.equal(retryPartition.sent.length, 10);
    assert.equal(retryPartition.failed.length, 0);
  });

  it('preserves earlier sent statuses on network error and stops remaining calls on 401/403/429', async () => {
    const recipients = ['a@co.com', 'b@co.com', 'c@co.com'];

    const netRes = await executeBulkEmailSend({
      recipients,
      delayMs: 0,
      sendOne: async ({ email }) => {
        if (email === 'b@co.com') throw new Error('offline');
        return { ok: true, data: { sent: true, messageId: `m_${email}` } };
      },
    });
    assert.equal(netRes.statuses['a@co.com'].ok, true);
    assert.equal(netRes.statuses['b@co.com'].ok, false);
    assert.equal(netRes.statuses['c@co.com'].ok, true);

    const authStop = await executeBulkEmailSend({
      recipients,
      delayMs: 0,
      sendOne: async ({ email }) => {
        if (email === 'b@co.com') {
          return { ok: false, status: 403, code: 'GMAIL_AUTH_FAILED', error: 'Token expired' };
        }
        return { ok: true, data: { sent: true, messageId: `m_${email}` } };
      },
    });
    assert.equal(authStop.gmailAuthFailed, true);
    assert.equal(authStop.attemptedCount, 2);
    assert.equal(authStop.statuses['a@co.com'].ok, true);
    assert.equal(authStop.statuses['b@co.com'].ok, false);
    assert.equal(authStop.statuses['c@co.com'], undefined);

    const rateStop = await executeBulkEmailSend({
      recipients,
      delayMs: 0,
      sendOne: async ({ email }) => {
        if (email === 'b@co.com') {
          return { ok: false, status: 429, code: 'GMAIL_RATE_LIMITED', error: 'Quota hit' };
        }
        return { ok: true, data: { sent: true, messageId: `m_${email}` } };
      },
    });
    assert.equal(rateStop.rateLimited, true);
    assert.equal(rateStop.attemptedCount, 2);
    assert.equal(rateStop.statuses['a@co.com'].ok, true);
    assert.equal(rateStop.statuses['b@co.com'].ok, false);
    assert.equal(rateStop.statuses['c@co.com'], undefined);

    const unauthStop = await executeBulkEmailSend({
      recipients,
      delayMs: 0,
      sendOne: async ({ email }) => {
        if (email === 'b@co.com') {
          return { ok: false, status: 401, error: 'Session expired' };
        }
        return { ok: true, data: { sent: true, messageId: `m_${email}` } };
      },
    });
    assert.equal(unauthStop.unauthorizedHit, true);
    assert.equal(unauthStop.attemptedCount, 2);
    assert.equal(unauthStop.statuses['a@co.com'].ok, true);
  });

  it('persists non-secret recipient send statuses while stripping any token or credential fields', async () => {
    const storage = createMemoryStorage();
    const sanitized = sanitizePersistedAutoEmailState({
      emailInputs: ['hr@acme.com'],
      subject: 'Hello',
      body: 'Applying',
      gmailAccessToken: 'ya29.SECRET_MUST_NOT_BE_SAVED',
      accessToken: 'jwt_SECRET',
      sendStatusByEmail: {
        'hr@acme.com': { ok: true, messageId: 'msg_1', attachedResume: true, fileName: 'CV.pdf' },
        'bad@acme.com': { ok: false, error: 'Failed', code: 'ERR' },
        'fake@acme.com': { ok: true }, // no messageId -> dropped
      },
    });

    assert.equal('gmailAccessToken' in sanitized, false);
    assert.equal('accessToken' in sanitized, false);
    assert.equal(sanitized.sendStatusByEmail['fake@acme.com'], undefined);

    await saveAutoEmailState('user_1', { ...sanitized, gmailAccessToken: 'ya29.NOPE' }, storage);
    const loaded = await loadAutoEmailState('user_1', storage);
    assert.equal(loaded.sendStatusByEmail['hr@acme.com'].ok, true);
    assert.equal(loaded.sendStatusByEmail['hr@acme.com'].messageId, 'msg_1');
    assert.equal(loaded.sendStatusByEmail['bad@acme.com'].ok, false);
    assert.equal(JSON.stringify(loaded).includes('ya29.NOPE'), false);
    assert.equal(JSON.stringify(loaded).includes('SECRET'), false);
  });
});

describe('Auto Email UI layout, cleanup & isolation', () => {
  it('places + Add email fixed on the Email header row and removes unnecessary labels/placeholders/draft copy', () => {
    const src = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/email/AutoEmailScreen.jsx'),
      'utf8'
    );
    const appSrc = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/App.jsx'),
      'utf8'
    );

    // + Add email lives on the same flex justify-between row as the Email label, before emailInputs.map.
    const rowIdx = src.indexOf('flex items-center justify-between gap-2');
    const addBtnIdx = src.indexOf('Add another recipient email');
    const inputsMapIdx = src.indexOf('emailInputs.map((val, index)');
    assert.ok(rowIdx > 0 && addBtnIdx > rowIdx && addBtnIdx < inputsMapIdx);

    // Removed unnecessary UI elements & dummy placeholders.
    assert.doesNotMatch(src, /Resume ready|No resume/);
    assert.doesNotMatch(src, /hiring@company\.com/);
    assert.doesNotMatch(src, /Sent directly through your Gmail account/);
    assert.doesNotMatch(src, /Create Gmail Draft|Open Gmail Drafts/);
    assert.doesNotMatch(src, /Confirmed by Gmail/);
    assert.doesNotMatch(appSrc, /AI email & Gmail draft with resume/);

    // Keeps essential features, validation, duplicate-click protection & retry failed.
    assert.match(src, /Data <span className="text-rose-600">\*<\/span>/);
    assert.match(src, /Extra Notes/);
    assert.match(src, /Attach resume/);
    assert.match(src, /sendingRef\.current/);
    assert.match(src, /executeBulkEmailSend/);
    assert.match(src, /Sending \{sendProgress\.current\} of \{sendProgress\.total\}/);
    assert.match(src, /Retry Failed \(\{failedRecipients\.length\}\)/);
    assert.match(src, /Sent \(\{sentRecipients\.length\}\)/);
    assert.match(src, /Failed \(\{failedRecipients\.length\}\)/);
    assert.match(src, /findInvalidEmailInputs/);
    assert.match(src, /loadAutoEmailState/);
    assert.match(src, /saveAutoEmailState/);
  });
});
