import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EMAIL_QUEUE_STATUS,
  buildQueueItemsFromGeneration,
  computeBackoffDelayMs,
  deriveCompanyHintFromEmail,
  executeBulkEmailGeneration,
  executeQueueSendBatch,
  formatRateLimitSource,
  getBatchCounts,
  isRetryableRateLimitOrTransient,
  loadAutoEmailState,
  partitionEmailQueue,
  saveAutoEmailState,
} from '../src/popup/utils/emailHelpers.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    async get(key) {
      return map.has(key) ? { [key]: map.get(key) } : {};
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) map.set(k, v);
    },
    async remove(key) {
      map.delete(key);
    },
  };
}

function make81Items(prefix = 'r') {
  return Array.from({ length: 81 }, (_, idx) => {
    const n = idx + 1;
    return {
      id: `${prefix}_${n}`,
      recipientEmail: `hr${n}@company${n}.com`,
      companyName: `Company${n}`,
      jobTitle: 'Software Engineer',
      subject: `Application - Company${n}`,
      body: `Dear Hiring Team,\n\nI am excited to apply for the Software Engineer role at Company${n}.\n\nRegards,\nCandidate`,
      attachResume: true,
      status: EMAIL_QUEUE_STATUS.READY,
      idempotencyKey: `idem_${prefix}_${n}`,
      error: '',
      errorCode: '',
      errorSource: '',
      attempts: 0,
      messageId: null,
    };
  });
}

describe('Auto Email bulk reliability — 81 recipients, controlled queue, 429 backoff & zero duplicates', () => {
  it('computes exponential backoff with jitter and respects Retry-After headers', () => {
    assert.equal(
      computeBackoffDelayMs({
        attempt: 1,
        baseBackoffMs: 1000,
        maxBackoffMs: 15000,
        jitterRatio: 0.2,
        randomFn: () => 0,
      }),
      1000
    );
    assert.equal(
      computeBackoffDelayMs({
        attempt: 3,
        baseBackoffMs: 1000,
        maxBackoffMs: 15000,
        jitterRatio: 0.2,
        randomFn: () => 1,
      }),
      4800
    );
    assert.equal(
      computeBackoffDelayMs({
        attempt: 1,
        retryAfterSeconds: 5,
        baseBackoffMs: 1000,
        maxBackoffMs: 15000,
        jitterRatio: 0.2,
        randomFn: () => 0,
      }),
      5000
    );
    // Capped to maxBackoffMs
    assert.equal(
      computeBackoffDelayMs({
        attempt: 1,
        retryAfterSeconds: 999,
        baseBackoffMs: 1000,
        maxBackoffMs: 12000,
        randomFn: () => 0,
      }),
      12000
    );
  });

  it('distinguishes rate-limit sources and never retries permanent or ambiguous Gmail errors', () => {
    assert.equal(formatRateLimitSource({ code: 'GMAIL_RATE_LIMITED' }), 'Gmail API rate limit');
    assert.equal(formatRateLimitSource({ code: 'GMAIL_SEND_RATE_LIMITED' }), 'Autofy send rate limit');
    assert.equal(formatRateLimitSource({ code: 'EMAIL_GENERATE_RATE_LIMITED' }), 'Auto Email AI rate limit');
    assert.equal(formatRateLimitSource({ code: 'AI_RATE_LIMITED' }), 'AI provider rate limit');

    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 429 }), true);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 503 }), true);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 400 }), false);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 401 }), false);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 403 }), false);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 404, code: 'RESUME_NOT_FOUND' }), false);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 504, code: 'GMAIL_TIMEOUT' }), false);
    assert.equal(isRetryableRateLimitOrTransient({ ok: false, status: 0, code: 'NETWORK_ERROR' }), false);
  });

  it('processes 81 AI generation items with bounded concurrency, 429 recovery, and permanent error isolation', async () => {
    const queue = make81Items('gen').map((item) => ({
      ...item,
      subject: '',
      body: '',
      status: EMAIL_QUEUE_STATUS.PENDING,
    }));

    let inFlight = 0;
    let peakInFlight = 0;
    const attemptsById = new Map();
    const sleeps = [];

    const result = await executeBulkEmailGeneration({
      queue,
      concurrency: 2,
      spacingMs: 0,
      maxRetries: 2,
      baseBackoffMs: 100,
      maxBackoffMs: 1000,
      randomFn: () => 0,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      generateOne: async (item) => {
        inFlight += 1;
        peakInFlight = Math.max(peakInFlight, inFlight);
        const attempt = (attemptsById.get(item.id) || 0) + 1;
        attemptsById.set(item.id, attempt);
        await Promise.resolve();
        inFlight -= 1;

        // Simulate temporary 429 on recipients 12..30 (recover on attempt 2 with Retry-After)
        const num = Number(item.id.split('_')[1]);
        if (num >= 12 && num <= 30 && attempt === 1) {
          return {
            ok: false,
            status: 429,
            code: 'AI_RATE_LIMITED',
            retryAfterSeconds: 1,
            error: 'Rate limit hit',
          };
        }
        // Simulate permanent 400 validation error on recipient 45 (must NOT retry)
        if (num === 45) {
          return {
            ok: false,
            status: 400,
            code: 'INVALID_INPUT',
            error: 'Unsupported job data for recipient 45',
          };
        }
        return {
          ok: true,
          data: {
            subject: `Application at ${item.companyName}`,
            body: `Dear Hiring Team,\n\nI am excited to apply at ${item.companyName}.`,
            extracted: { companyName: item.companyName, jobTitle: 'Software Engineer' },
          },
        };
      },
    });

    assert.ok(peakInFlight <= 2, `Expected peak concurrency <= 2, got ${peakInFlight}`);
    assert.equal(result.generatedCount, 80);
    assert.equal(result.failedCount, 1);
    assert.equal(attemptsById.get('gen_45'), 1, 'Permanent 400 must not be retried');
    assert.equal(attemptsById.get('gen_12'), 2, 'Temporary 429 must recover after backoff');
    assert.ok(sleeps.includes(1000), 'Retry-After: 1 must be honored');

    const parts = partitionEmailQueue(result.queue);
    assert.equal(parts.ready.length, 80);
    assert.equal(parts.aiFailed.length, 1);
    assert.equal(parts.aiFailed[0].error, 'Unsupported job data for recipient 45');
  });

  it('sends 81 recipients with 429 backoff recovery, persists partial state across reopen, and never duplicates Sent items', async () => {
    const storage = createMemoryStorage();
    const queue = make81Items('snd');
    const sentCountByRecipient = new Map();
    const attemptsByRecipient = new Map();
    const backoffWaits = [];
    let simulatePass = 1;

    const firstPass = await executeQueueSendBatch({
      queue,
      targetIds: queue.map((i) => i.id),
      delayMs: 0,
      maxRateLimitRetries: 2,
      baseBackoffMs: 100,
      maxBackoffMs: 500,
      randomFn: () => 0,
      sleep: async (ms) => backoffWaits.push(ms),
      sendOne: async (item) => {
        const n = Number(item.id.split('_')[1]);
        const att = (attemptsByRecipient.get(item.id) || 0) + 1;
        attemptsByRecipient.set(item.id, att);

        // Recipients 12..15 hit temporary 429 on first attempt and recover after backoff!
        if (simulatePass === 1 && n >= 12 && n <= 15 && att === 1) {
          return {
            ok: false,
            status: 429,
            code: 'GMAIL_RATE_LIMITED',
            retryAfterSeconds: 0.2,
            error: 'Temporary Gmail rate limit',
          };
        }
        // Recipients 20 & 21 fail with temporary 502 on pass 1 (recoverable on Retry Failed!)
        if (simulatePass === 1 && (n === 20 || n === 21)) {
          return {
            ok: false,
            status: 502,
            code: 'GMAIL_PROVIDER_ERROR',
            error: 'Temporary provider error',
          };
        }
        // Recipient 30 times out -> MUST become 'uncertain' (never blindly resent!)
        if (simulatePass === 1 && n === 30) {
          return {
            ok: false,
            status: 504,
            code: 'GMAIL_TIMEOUT',
            error: 'Timed out waiting for Gmail',
          };
        }

        sentCountByRecipient.set(item.id, (sentCountByRecipient.get(item.id) || 0) + 1);
        return {
          ok: true,
          data: {
            sent: true,
            messageId: `gmsg_${item.id}`,
            attachedResume: true,
            fileName: 'Resume.pdf',
          },
        };
      },
    });

    assert.equal(firstPass.newlySentIds.length, 78);
    assert.ok(backoffWaits.length >= 4, 'Temporary 429s must wait before retrying');

    const counts1 = getBatchCounts(firstPass.queue);
    assert.equal(counts1.total, 81);
    assert.equal(counts1.sent, 78);
    assert.equal(counts1.gmailFailed, 2);
    assert.equal(counts1.uncertain, 1);

    // Simulate panel close + reopen persistence!
    await saveAutoEmailState(
      'u_81',
      {
        queue: firstPass.queue,
        batchSentCount: counts1.sent,
        sentKeyHistory: firstPass.newlySentKeys,
      },
      storage
    );
    const restored = await loadAutoEmailState('u_81', storage, { preserveSending: false });
    assert.equal(restored.queue.length, 81);
    assert.equal(restored.queue.filter((i) => i.status === EMAIL_QUEUE_STATUS.SENT && i.messageId).length, 78);
    assert.equal(restored.queue.find((i) => i.id === 'snd_30').status, EMAIL_QUEUE_STATUS.UNCERTAIN);

    // Retry ALL IDs including already-sent + uncertain (with verification returning 'sent' for snd_30!)
    simulatePass = 2;
    const verifiedCalls = [];
    const retryPass = await executeQueueSendBatch({
      queue: restored.queue,
      targetIds: restored.queue.map((i) => i.id),
      sentKeyHistory: restored.sentKeyHistory,
      delayMs: 0,
      maxRateLimitRetries: 2,
      verifyBeforeRetry: async (keys) => {
        verifiedCalls.push(...keys);
        return {
          statuses: {
            idem_snd_30: {
              status: 'sent',
              messageId: 'gmsg_verified_30',
              attachedResume: true,
              fileName: 'Resume.pdf',
            },
          },
        };
      },
      sendOne: async (item) => {
        sentCountByRecipient.set(item.id, (sentCountByRecipient.get(item.id) || 0) + 1);
        return {
          ok: true,
          data: { sent: true, messageId: `gmsg_retry_${item.id}`, attachedResume: true },
        };
      },
    });

    assert.deepEqual(verifiedCalls, ['idem_snd_30']);
    // Every single sent recipient MUST have been POSTed to Gmail AT MOST ONCE!
    for (let n = 1; n <= 81; n += 1) {
      const id = `snd_${n}`;
      if (n === 30) {
        assert.equal(sentCountByRecipient.get(id) || 0, 0, 'Verified uncertain email must NOT be resent');
      } else {
        assert.equal(sentCountByRecipient.get(id), 1, `Recipient ${id} must be sent exactly once`);
      }
    }
    const counts2 = getBatchCounts(retryPass.queue);
    assert.equal(counts2.sent, 81);
    assert.equal(counts2.failed, 0);
    assert.equal(counts2.uncertain, 0);
  });

  it('derives corporate company hints safely and never guesses free-mail domains', () => {
    assert.equal(deriveCompanyHintFromEmail('hr@acme-labs.com'), 'Acme Labs');
    assert.equal(deriveCompanyHintFromEmail('jobs@careers.stripe.com'), 'Stripe');
    assert.equal(deriveCompanyHintFromEmail('someone@gmail.com'), '');
    assert.equal(deriveCompanyHintFromEmail('recruiter@outlook.com'), '');

    const built = buildQueueItemsFromGeneration({
      recipients: ['hr@alpha.io', 'talent@beta.dev'],
      subject: 'Application for Backend Developer',
      body: 'I am excited to apply for the Backend Developer role.',
      extractedMeta: { jobTitle: 'Backend Developer', companyName: '' },
      attachResume: true,
      makeId: (() => {
        let i = 0;
        return () => `b_${++i}`;
      })(),
    });
    assert.equal(built[0].companyName, 'Alpha');
    assert.equal(built[1].companyName, 'Beta');
    assert.equal(built[0].status, EMAIL_QUEUE_STATUS.READY);
    assert.equal(built[0].attachResume, true);
  });
});
