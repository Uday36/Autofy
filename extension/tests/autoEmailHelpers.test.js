import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  EMAIL_QUEUE_STATUS,
  MAX_AUTO_EMAIL_QUEUE_SIZE,
  appendEmailsToQueue,
  buildQueueItemsFromGeneration,
  classifySendOutcome,
  executeQueueSendBatch,
  extractContactEmails,
  findInvalidEmailInputs,
  formatBatchSummary,
  formatQueueSendButtonLabel,
  formatSuccessHeading,
  formatSuccessSubtitle,
  isValidEmailAddress,
  loadAutoEmailState,
  partitionEmailQueue,
  removeQueuedEmail,
  resolveRecipientList,
  sanitizePersistedAutoEmailState,
  saveAutoEmailState,
  updateQueuedEmail,
  validateQueueBeforeSend,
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

  it('formats queue send labels, progress labels, summaries, and single success copy', () => {
    assert.equal(formatQueueSendButtonLabel({ pendingCount: 1 }), 'Send Email');
    assert.equal(formatQueueSendButtonLabel({ pendingCount: 4 }), 'Send All Emails (4)');
    assert.equal(
      formatQueueSendButtonLabel({
        pendingCount: 5,
        busyProgress: { current: 2, total: 5 },
      }),
      'Sending 2 of 5...'
    );
    assert.equal(formatBatchSummary({ sentCount: 3, failedCount: 2 }), '3 sent · 2 failed');
    assert.equal(
      formatBatchSummary({ sentCount: 3, failedCount: 1, uncertainCount: 1 }),
      '3 sent · 1 failed · 1 unconfirmed'
    );
    assert.equal(formatSuccessHeading(1), 'Email Sent!');
    assert.equal(formatSuccessHeading(3), 'Emails Sent!');
    assert.equal(formatSuccessSubtitle(1), '1 email successfully sent.');
    assert.equal(formatSuccessSubtitle(3), '3 emails successfully sent.');
  });
});

describe('Auto Email multi-generation queue — independent items, editing & removal', () => {
  it('appends Email A, Email B, Email C independently and editing one never modifies others', () => {
    let idSeq = 0;
    let keySeq = 0;
    const makeId = () => `id_${++idSeq}`;
    const makeKey = (e) => `key_${++keySeq}_${e}`;

    const itemA = buildQueueItemsFromGeneration({
      recipients: ['a@company1.com'],
      subject: 'Role A',
      body: 'Body A',
      extractedMeta: { companyName: 'Company A', jobTitle: 'Backend Engineer' },
      attachResume: true,
      makeId,
      makeKey,
    });
    const itemB = buildQueueItemsFromGeneration({
      recipients: ['b@company2.com'],
      subject: 'Role B',
      body: 'Body B',
      extractedMeta: { companyName: 'Company B', jobTitle: 'Frontend Engineer' },
      attachResume: false,
      makeId,
      makeKey,
    });
    const itemC = buildQueueItemsFromGeneration({
      recipients: ['c@company3.com'],
      subject: 'Role C',
      body: 'Body C',
      extractedMeta: { companyName: 'Company C', jobTitle: 'Full Stack Engineer' },
      attachResume: true,
      makeId,
      makeKey,
    });

    let queue = [];
    queue = appendEmailsToQueue(queue, itemA).queue;
    queue = appendEmailsToQueue(queue, itemB).queue;
    queue = appendEmailsToQueue(queue, itemC).queue;

    assert.equal(queue.length, 3);
    const originalKeyA = queue[0].idempotencyKey;
    const originalKeyB = queue[1].idempotencyKey;
    const originalKeyC = queue[2].idempotencyKey;

    // Edit ONLY Email B -> updates B's body & regenerates B's idempotencyKey; A and C stay untouched!
    queue = updateQueuedEmail(queue, 'id_2', { body: 'Edited Body B', attachResume: true }, { makeKey });
    assert.equal(queue[0].body, 'Body A');
    assert.equal(queue[0].idempotencyKey, originalKeyA);
    assert.equal(queue[1].body, 'Edited Body B');
    assert.equal(queue[1].attachResume, true);
    assert.notEqual(queue[1].idempotencyKey, originalKeyB);
    assert.equal(queue[2].body, 'Body C');
    assert.equal(queue[2].idempotencyKey, originalKeyC);

    // Removing Email B keeps A and C intact.
    const afterRemove = removeQueuedEmail(queue, 'id_2');
    assert.deepEqual(
      afterRemove.map((i) => i.recipientEmail),
      ['a@company1.com', 'c@company3.com']
    );

    // Refuses silently discarding queued items when limit is reached.
    const fullQueue = Array.from({ length: MAX_AUTO_EMAIL_QUEUE_SIZE }, (_, idx) => ({
      id: `full_${idx}`,
      recipientEmail: `u${idx}@co.com`,
      subject: 'S',
      body: 'B',
      status: EMAIL_QUEUE_STATUS.PENDING,
    }));
    const overflow = appendEmailsToQueue(fullQueue, itemA, MAX_AUTO_EMAIL_QUEUE_SIZE);
    assert.equal(overflow.ok, false);
    assert.equal(overflow.queue.length, MAX_AUTO_EMAIL_QUEUE_SIZE);
  });

  it('validates every targeted queued email before sending without silently skipping invalid items', () => {
    const queue = [
      { id: '1', recipientEmail: 'ok@co.com', subject: 'Sub', body: 'Body', status: 'pending' },
      { id: '2', recipientEmail: 'bad-email', subject: 'Sub', body: 'Body', status: 'pending' },
      { id: '3', recipientEmail: 'ok3@co.com', subject: '', body: 'Body', status: 'pending' },
    ];
    const check = validateQueueBeforeSend(queue, ['1', '2', '3']);
    assert.equal(check.ok, false);
    assert.deepEqual(check.invalidIds, ['2', '3']);
  });
});

describe('Auto Email bulk queue sender — progress, partial failure, retry & uncertain delivery', () => {
  it('sends separate individual emails with independent subject, body, recipient and attachment', async () => {
    const queue = [
      ...buildQueueItemsFromGeneration({
        recipients: ['company1@gmail.com'],
        subject: 'Sub 1',
        body: 'Body 1',
        attachResume: true,
        makeId: () => 'q1',
        makeKey: () => 'k1',
      }),
      ...buildQueueItemsFromGeneration({
        recipients: ['company2@gmail.com'],
        subject: 'Sub 2',
        body: 'Body 2',
        attachResume: false,
        makeId: () => 'q2',
        makeKey: () => 'k2',
      }),
      ...buildQueueItemsFromGeneration({
        recipients: ['company3@gmail.com'],
        subject: 'Sub 3',
        body: 'Body 3',
        attachResume: true,
        makeId: () => 'q3',
        makeKey: () => 'k3',
      }),
    ];

    const calls = [];
    const progress = [];
    const res = await executeQueueSendBatch({
      queue,
      targetIds: ['q1', 'q2', 'q3'],
      delayMs: 0,
      onProgress: (p) => progress.push(`${p.current}/${p.total}`),
      sendOne: async (item) => {
        calls.push({
          to: item.recipientEmail,
          subject: item.subject,
          body: item.body,
          attachResume: item.attachResume,
          key: item.idempotencyKey,
        });
        return { ok: true, data: { sent: true, messageId: `msg_${item.id}` } };
      },
    });

    assert.deepEqual(progress, ['1/3', '2/3', '3/3']);
    assert.deepEqual(calls, [
      { to: 'company1@gmail.com', subject: 'Sub 1', body: 'Body 1', attachResume: true, key: 'k1' },
      { to: 'company2@gmail.com', subject: 'Sub 2', body: 'Body 2', attachResume: false, key: 'k2' },
      { to: 'company3@gmail.com', subject: 'Sub 3', body: 'Body 3', attachResume: true, key: 'k3' },
    ]);
    assert.deepEqual(res.newlySentIds, ['q1', 'q2', 'q3']);
  });

  it('handles partial failure (3 sent · 2 failed), never resends sent items, and marks ambiguous outcomes uncertain', async () => {
    const queue = [1, 2, 3, 4, 5].map((n) => ({
      id: `q${n}`,
      recipientEmail: `hr${n}@corp.com`,
      companyName: `Corp ${n}`,
      jobTitle: 'Engineer',
      subject: `Sub ${n}`,
      body: `Body ${n}`,
      attachResume: true,
      status: EMAIL_QUEUE_STATUS.PENDING,
      idempotencyKey: `key_${n}`,
      error: '',
      errorCode: '',
      messageId: null,
    }));

    const firstPass = await executeQueueSendBatch({
      queue,
      targetIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
      delayMs: 0,
      sendOne: async (item) => {
        if (item.id === 'q2') return { ok: false, status: 502, error: 'Gmail error' };
        if (item.id === 'q4') return { ok: false, status: 502, error: 'Temp failure' };
        return { ok: true, data: { sent: true, messageId: `m_${item.id}` } };
      },
    });

    const p1 = partitionEmailQueue(firstPass.queue);
    assert.equal(p1.sent.length, 3);
    assert.equal(p1.failed.length, 2);
    assert.equal(formatBatchSummary({ sentCount: p1.sent.length, failedCount: p1.failed.length }), '3 sent · 2 failed');

    // Retry passing all 5 IDs + sentKeyHistory -> MUST send ONLY q2 and q4!
    const retryCalls = [];
    const retryPass = await executeQueueSendBatch({
      queue: firstPass.queue,
      targetIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
      sentKeyHistory: firstPass.newlySentKeys,
      delayMs: 0,
      sendOne: async (item) => {
        retryCalls.push(item.id);
        return { ok: true, data: { sent: true, messageId: `retry_${item.id}` } };
      },
    });
    assert.deepEqual(retryCalls, ['q2', 'q4']);
    assert.deepEqual(retryPass.newlySentIds, ['q2', 'q4']);

    // Ambiguous outcomes (timeout, missing messageId, network error) MUST become 'uncertain'.
    assert.equal(classifySendOutcome({ ok: true, data: { sent: true } }).status, EMAIL_QUEUE_STATUS.UNCERTAIN);
    assert.equal(classifySendOutcome({ ok: false, status: 504, code: 'GMAIL_TIMEOUT' }).status, EMAIL_QUEUE_STATUS.UNCERTAIN);
    assert.equal(classifySendOutcome({ ok: false, status: 0, code: 'NETWORK_ERROR' }).status, EMAIL_QUEUE_STATUS.UNCERTAIN);

    const netBatch = await executeQueueSendBatch({
      queue: [queue[0], queue[1]],
      targetIds: ['q1', 'q2'],
      delayMs: 0,
      sendOne: async (item) => {
        if (item.id === 'q1') return { ok: true, data: { sent: true, messageId: 'ok1' } };
        throw new Error('socket dropped');
      },
    });
    assert.equal(netBatch.queue[0].status, EMAIL_QUEUE_STATUS.SENT);
    assert.equal(netBatch.queue[1].status, EMAIL_QUEUE_STATUS.UNCERTAIN);
  });

  it('stops remaining sends cleanly on 401, 403/token expiry, and 429 rate limits', async () => {
    const mkQueue = () =>
      ['q1', 'q2', 'q3'].map((id) => ({
        id,
        recipientEmail: `${id}@co.com`,
        subject: 'S',
        body: 'B',
        attachResume: false,
        status: EMAIL_QUEUE_STATUS.PENDING,
        idempotencyKey: `k_${id}`,
      }));

    const authStop = await executeQueueSendBatch({
      queue: mkQueue(),
      targetIds: ['q1', 'q2', 'q3'],
      delayMs: 0,
      sendOne: async (item) => {
        if (item.id === 'q2') return { ok: false, status: 403, code: 'GMAIL_TOKEN_EXPIRED', error: 'Expired' };
        return { ok: true, data: { sent: true, messageId: `m_${item.id}` } };
      },
    });
    assert.equal(authStop.gmailAuthFailed, true);
    assert.equal(authStop.attemptedCount, 2);
    assert.equal(authStop.queue[0].status, EMAIL_QUEUE_STATUS.SENT);
    assert.equal(authStop.queue[1].status, EMAIL_QUEUE_STATUS.FAILED);
    assert.equal(authStop.queue[2].status, EMAIL_QUEUE_STATUS.PENDING);

    const rateStop = await executeQueueSendBatch({
      queue: mkQueue(),
      targetIds: ['q1', 'q2', 'q3'],
      delayMs: 0,
      sendOne: async (item) => {
        if (item.id === 'q2') return { ok: false, status: 429, code: 'GMAIL_RATE_LIMITED', error: 'Rate limit' };
        return { ok: true, data: { sent: true, messageId: `m_${item.id}` } };
      },
    });
    assert.equal(rateStop.rateLimited, true);
    assert.equal(rateStop.attemptedCount, 2);
    assert.equal(rateStop.queue[2].status, EMAIL_QUEUE_STATUS.PENDING);

    const unauthStop = await executeQueueSendBatch({
      queue: mkQueue(),
      targetIds: ['q1', 'q2', 'q3'],
      delayMs: 0,
      sendOne: async (item) => {
        if (item.id === 'q2') return { ok: false, status: 401, error: 'Autofy expired' };
        return { ok: true, data: { sent: true, messageId: `m_${item.id}` } };
      },
    });
    assert.equal(unauthStop.unauthorizedHit, true);
    assert.equal(unauthStop.attemptedCount, 2);
  });

  it('persists non-secret queue state, converts mid-flight sending items to uncertain, and strips all tokens', async () => {
    const storage = createMemoryStorage();
    const sanitized = sanitizePersistedAutoEmailState({
      gmailAccessToken: 'ya29.NEVER_STORE',
      accessToken: 'jwt_NEVER_STORE',
      queue: [
        {
          id: 'q1',
          recipientEmail: 'hr@acme.com',
          subject: 'Hello',
          body: 'World',
          status: EMAIL_QUEUE_STATUS.SENDING, // interrupted mid-flight -> must restore as uncertain!
          idempotencyKey: 'k1',
        },
        {
          id: 'q2',
          recipientEmail: 'bad@acme.com',
          subject: 'Hello',
          body: 'World',
          status: EMAIL_QUEUE_STATUS.SENT, // missing messageId -> must NOT restore as sent!
          idempotencyKey: 'k2',
        },
      ],
      batchSentCount: 2,
      sentKeyHistory: ['old_k1', 'old_k2'],
      lastBatchSuccess: { count: 3, sentAt: 12345 },
    });

    assert.equal('gmailAccessToken' in sanitized, false);
    assert.equal('accessToken' in sanitized, false);
    assert.equal(sanitized.queue[0].status, EMAIL_QUEUE_STATUS.UNCERTAIN);
    assert.equal(sanitized.queue[1].status, EMAIL_QUEUE_STATUS.UNCERTAIN);

    await saveAutoEmailState('user_1', { ...sanitized, gmailAccessToken: 'ya29.NOPE' }, storage);
    const loaded = await loadAutoEmailState('user_1', storage);
    assert.equal(loaded.batchSentCount, 2);
    assert.deepEqual(loaded.sentKeyHistory, ['old_k1', 'old_k2']);
    assert.equal(loaded.lastBatchSuccess.count, 3);
    assert.equal(JSON.stringify(loaded).includes('ya29.'), false);
    assert.equal(JSON.stringify(loaded).includes('NEVER_STORE'), false);
  });
});

describe('Auto Email UI layout, queue & single success indicator', () => {
  it('uses Review Emails queue, GMAIL_SEND_EMAIL (no raw token in UI), fixed + Add email, and single success card', () => {
    const src = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/email/AutoEmailScreen.jsx'),
      'utf8'
    );
    const successSrc = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/email/AutoEmailSuccessCard.jsx'),
      'utf8'
    );
    const appSrc = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/App.jsx'),
      'utf8'
    );

    const rowIdx = src.indexOf('flex items-center justify-between gap-2');
    const addBtnIdx = src.indexOf('Add another recipient email');
    const inputsMapIdx = src.indexOf('emailInputs.map((val, index)');
    assert.ok(rowIdx > 0 && addBtnIdx > rowIdx && addBtnIdx < inputsMapIdx);

    assert.match(src, /Review Emails \(\{queue\.length\}\)/);
    assert.match(src, /EXTENSION_MESSAGES\.GMAIL_SEND_EMAIL/);
    assert.doesNotMatch(src, /gmailAccessToken|authRes\.accessToken/);
    assert.match(src, /AutoEmailSuccessCard/);
    assert.match(src, /queue\.length === 0 && lastBatchSuccess/);
    assert.match(src, /setLastBatchSuccess\(null\)/);
    assert.match(src, /Retry Failed \(\{failedItems\.length\}\)/);
    assert.match(src, /Sending \{sendProgress\.current\} of \{sendProgress\.total\}\.\.\./);
    assert.doesNotMatch(src, /Resume ready|No resume|hiring@company\.com/);
    assert.doesNotMatch(src, /Create Gmail Draft|Open Gmail Drafts/);
    assert.doesNotMatch(appSrc, /AI email & Gmail draft with resume/);
    assert.match(successSrc, /auto-email-success-card/);
    assert.match(successSrc, /IconCheckCircle/);
  });
});
