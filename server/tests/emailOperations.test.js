import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import {
  EMAIL_OPERATION_STATUSES,
  EMAIL_RECIPIENT_STATUSES,
} from '../../shared/constants.js';
import {
  __resetOperationRunnersForTests,
  createEmailOperation,
  getEmailOperationDetail,
  processEmailOperation,
  recoverInterruptedEmailOperations,
  retryFailedOperationRecipients,
  verifyOperationUncertainRecipients,
} from '../src/services/emailOperationService.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const routesDir = path.resolve(currentDir, '../src/routes');

function withDb(fn) {
  return async () => {
    const prev = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      if (prev) Object.defineProperty(mongoose.connection, 'readyState', prev);
      else delete mongoose.connection.readyState;
    }
  };
}

function matchFilter(doc, filter = {}) {
  for (const [k, v] of Object.entries(filter)) {
    if (k === '$or') {
      if (!v.some((sub) => matchFilter(doc, sub))) return false;
      continue;
    }
    const val = doc[k];
    if (v && typeof v === 'object' && !(v instanceof Date) && !Array.isArray(v)) {
      if ('$in' in v && !v.$in.includes(val)) return false;
      if ('$lte' in v && !(val !== null && val !== undefined && new Date(val).getTime() <= new Date(v.$lte).getTime())) {
        return false;
      }
      continue;
    }
    if (v === null) {
      if (val !== null && val !== undefined) return false;
      continue;
    }
    if (String(val) !== String(v)) return false;
  }
  return true;
}

function applyUpdate(doc, update = {}) {
  if (update.$set) Object.assign(doc, update.$set);
  if (update.$inc) {
    for (const [k, delta] of Object.entries(update.$inc)) {
      doc[k] = (Number(doc[k]) || 0) + Number(delta);
    }
  }
}

function createMemoryModels() {
  const ops = [];
  const recs = [];
  const sendRecords = [];

  const OperationModel = {
    rows: ops,
    create: async (doc) => {
      const cloned = { ...doc, createdAt: new Date(), updatedAt: new Date() };
      ops.push(cloned);
      return { ...cloned, toObject: () => ({ ...cloned }) };
    },
    findOne: (filter) => ({
      lean: async () => {
        const found = ops.find((o) => matchFilter(o, filter));
        return found ? { ...found } : null;
      },
    }),
    find: (filter) => ({
      sort: () => ({
        limit: () => ({
          lean: async () => ops.filter((o) => matchFilter(o, filter)).map((o) => ({ ...o })),
        }),
      }),
      lean: async () => ops.filter((o) => matchFilter(o, filter)).map((o) => ({ ...o })),
    }),
    updateOne: async (filter, update) => {
      const found = ops.find((o) => matchFilter(o, filter));
      if (found) {
        applyUpdate(found, update);
        found.updatedAt = new Date();
      }
      return { modifiedCount: found ? 1 : 0 };
    },
  };

  const RecipientModel = {
    rows: recs,
    insertMany: async (docs) => {
      const now = Date.now();
      docs.forEach((d, idx) => recs.push({ ...d, createdAt: new Date(now + idx), updatedAt: new Date(now + idx) }));
      return docs;
    },
    find: (filter) => ({
      sort: () => ({
        lean: async () =>
          recs
            .filter((r) => matchFilter(r, filter))
            .sort((a, b) => a.createdAt - b.createdAt)
            .map((r) => ({ ...r })),
      }),
      lean: async () => recs.filter((r) => matchFilter(r, filter)).map((r) => ({ ...r })),
    }),
    countDocuments: async (filter) => recs.filter((r) => matchFilter(r, filter)).length,
    findOneAndUpdate: async (filter, update) => {
      const found = recs.find((r) => matchFilter(r, filter));
      if (!found) return null;
      applyUpdate(found, update);
      found.updatedAt = new Date();
      return { ...found, toObject: () => ({ ...found }) };
    },
    updateOne: async (filter, update) => {
      const found = recs.find((r) => matchFilter(r, filter));
      if (found) {
        applyUpdate(found, update);
        found.updatedAt = new Date();
      }
      return { modifiedCount: found ? 1 : 0 };
    },
    updateMany: async (filter, update) => {
      let modifiedCount = 0;
      for (const r of recs) {
        if (matchFilter(r, filter)) {
          applyUpdate(r, update);
          r.updatedAt = new Date();
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    },
  };

  const SendRecordModel = {
    rows: sendRecords,
    find: (filter) => ({
      lean: async () => sendRecords.filter((s) => matchFilter(s, filter)).map((s) => ({ ...s })),
    }),
  };

  return { OperationModel, RecipientModel, SendRecordModel };
}

function makeRecipients(count, prefix = 'rec') {
  return Array.from({ length: count }, (_, i) => ({
    email: `hr${i + 1}@${prefix}${i + 1}.com`,
    name: `Hiring ${i + 1}`,
  }));
}

describe('Auto Email Normal (1-2) & Bulk (3-200) Persistent Operation Engine', () => {
  beforeEach(() => {
    __resetOperationRunnersForTests();
  });

  it('prevents regression: no Auto Email route imports or attaches applicationAnswerLimiter', () => {
    const emailRoutesSrc = fs.readFileSync(
      path.join(routesDir, 'applicationEmailRoutes.js'),
      'utf8'
    );
    assert.doesNotMatch(emailRoutesSrc, /applicationAnswerLimiter/);
    assert.match(emailRoutesSrc, /applicationEmailGenerateLimiter/);
    assert.match(emailRoutesSrc, /applicationEmailSendLimiter/);
    assert.match(emailRoutesSrc, /applicationEmailOperationLimiter/);
  });

  it(
    'runs Normal mode for 1 and 2 recipients with zero artificial bulk spacing and enforces user isolation',
    withDb(async () => {
      const models = createMemoryModels();
      const sleeps = [];

      for (const count of [1, 2]) {
        const created = await createEmailOperation(
          {
            userId: 'user_a',
            recipients: makeRecipients(count, `norm${count}`),
            jobDescription: 'Hiring a Node.js and MongoDB backend engineer.',
            attachResume: true,
          },
          models
        );
        assert.equal(created.mode, 'normal');
        assert.equal(created.totalCount, count);

        const done = await processEmailOperation(
          { userId: 'user_a', operationId: created.operationId },
          {
            ...models,
            sleepFn: async (ms) => sleeps.push(ms),
            generateFn: async ({ recipientEmail, companyName }) => ({
              subject: `Application - ${companyName}`,
              body: `I am excited to apply via ${recipientEmail}.`,
              warnings: [],
            }),
            sendFn: async ({ recipientEmail }) => ({
              sent: true,
              messageId: `gmsg_${recipientEmail}`,
              attachedResume: true,
              fileName: 'Resume.pdf',
              sentAt: new Date().toISOString(),
            }),
          }
        );

        assert.equal(done.status, EMAIL_OPERATION_STATUSES.COMPLETED);
        assert.equal(done.counts.sent, count);
        assert.equal(sleeps.length, 0, 'Normal 1-2 email mode must introduce zero artificial delay');

        // User B must never access User A's operation!
        await assert.rejects(
          () => getEmailOperationDetail({ userId: 'user_b', operationId: created.operationId }, models),
          (err) => err.statusCode === 404
        );
      }
    })
  );

  for (const size of [100, 143, 150, 200]) {
    it(
      `processes ${size}-recipient bulk operation automatically with bounded concurrency and zero duplicates`,
      withDb(async () => {
        const models = createMemoryModels();
        const op = await createEmailOperation(
          {
            userId: 'user_bulk',
            recipients: makeRecipients(size, `b${size}`),
            jobDescription: 'Seeking a Full Stack Engineer proficient in React and Node.js.',
            attachResume: true,
          },
          models
        );
        assert.equal(op.mode, 'bulk');
        assert.equal(op.totalCount, size);

        let aiInFlight = 0;
        let aiPeak = 0;
        const sentByEmail = new Map();

        const finished = await processEmailOperation(
          {
            userId: 'user_bulk',
            operationId: op.operationId,
            baseBackoffMs: 1,
            maxBackoffMs: 10,
          },
          {
            ...models,
            sleepFn: async () => {},
            randomFn: () => 0,
            generateFn: async ({ recipientEmail, companyName }) => {
              aiInFlight += 1;
              aiPeak = Math.max(aiPeak, aiInFlight);
              await Promise.resolve();
              aiInFlight -= 1;
              return {
                subject: `Application at ${companyName}`,
                body: `I am excited to apply for the role at ${companyName}.`,
                warnings: [],
              };
            },
            sendFn: async ({ recipientEmail }) => {
              sentByEmail.set(recipientEmail, (sentByEmail.get(recipientEmail) || 0) + 1);
              return {
                sent: true,
                messageId: `msg_${recipientEmail}`,
                attachedResume: true,
                fileName: 'Resume.pdf',
                sentAt: new Date().toISOString(),
              };
            },
          }
        );

        assert.ok(aiPeak <= 2, `Expected AI concurrency <= 2, got ${aiPeak}`);
        assert.equal(finished.status, EMAIL_OPERATION_STATUSES.COMPLETED);
        assert.equal(finished.counts.total, size);
        assert.equal(finished.counts.generated, size);
        assert.equal(finished.counts.sent, size);
        for (const [, count] of sentByEmail.entries()) {
          assert.equal(count, 1, 'Every recipient must be sent exactly once');
        }
      })
    );
  }

  it(
    'rejects >200 unique recipients clearly without silently truncating',
    withDb(async () => {
      const models = createMemoryModels();
      await assert.rejects(
        () =>
          createEmailOperation(
            {
              userId: 'user_bulk',
              recipients: makeRecipients(201, 'over'),
              jobDescription: 'Hiring backend engineers.',
            },
            models
          ),
        (err) => err.statusCode === 400 && err.code === 'RECIPIENT_LIMIT_EXCEEDED'
      );
    })
  );

  it(
    'handles Gemini 429, Gmail 429, 502/503/504, permanent errors, Retry Failed reuse vs regeneration, uncertain verification, concurrent retries, and restart recovery',
    withDb(async () => {
      const models = createMemoryModels();
      const op = await createEmailOperation(
        {
          userId: 'user_mix',
          recipients: makeRecipients(10, 'mix'),
          jobDescription: 'Hiring a Java and Node.js engineer.',
          attachResume: true,
        },
        models
      );

      const genCalls = new Map();
      const sendCalls = new Map();
      const backoffWaits = [];
      let pass = 1;

      const first = await processEmailOperation(
        {
          userId: 'user_mix',
          operationId: op.operationId,
          maxRateLimitRetries: 2,
          baseBackoffMs: 100,
          maxBackoffMs: 500,
        },
        {
          ...models,
          sleepFn: async (ms) => {
            if (ms >= 100) backoffWaits.push(ms);
          },
          randomFn: () => 0,
          generateFn: async ({ recipientEmail }) => {
            const n = Number(recipientEmail.match(/^hr(\d+)@/)[1]);
            const count = (genCalls.get(recipientEmail) || 0) + 1;
            genCalls.set(recipientEmail, count);

            // #2: Gemini 429 with Retry-After on attempt 1 -> recovers automatically!
            if (pass === 1 && n === 2 && count === 1) {
              const err = new Error('Gemini 429');
              err.statusCode = 429;
              err.code = 'AI_RATE_LIMITED';
              err.retryAfterSeconds = 0.2;
              throw err;
            }
            // #3: Permanent AI 400 on pass 1 -> AI Generation Failed (regenerates on Retry Failed!)
            if (pass === 1 && n === 3) {
              const err = new Error('AI blocked for recipient 3');
              err.statusCode = 400;
              err.code = 'AI_CONTENT_BLOCKED';
              throw err;
            }
            // #4: Transient 503 on pass 1 -> recovers automatically on attempt 2!
            if (pass === 1 && n === 4 && count === 1) {
              const err = new Error('Overloaded');
              err.statusCode = 503;
              err.code = 'AI_OVERLOADED';
              throw err;
            }
            return {
              subject: `Application #${n}`,
              body: `I am excited to apply for #${n}.`,
              warnings: [],
            };
          },
          sendFn: async ({ recipientEmail, idempotencyKey }) => {
            const n = Number(recipientEmail.match(/^hr(\d+)@/)[1]);
            const count = (sendCalls.get(recipientEmail) || 0) + 1;
            sendCalls.set(recipientEmail, count);

            // #5: Gmail 429 with Retry-After -> recovers automatically!
            if (pass === 1 && n === 5 && count === 1) {
              const err = new Error('Gmail rate limit');
              err.statusCode = 429;
              err.code = 'GMAIL_RATE_LIMITED';
              err.retryAfterSeconds = 0.3;
              throw err;
            }
            // #6: Gmail 502 permanent-ish failure on pass 1 -> Gmail Sending Failed (REUSES content on retry!)
            if (pass === 1 && n === 6) {
              const err = new Error('Gmail 502 failure');
              err.statusCode = 502;
              err.code = 'GMAIL_PROVIDER_ERROR';
              throw err;
            }
            // #7: Gmail 504 timeout -> Sending Confirmation Unknown (verified before retry!)
            if (pass === 1 && n === 7) {
              models.SendRecordModel.rows.push({
                userId: 'user_mix',
                idempotencyKey,
                status: 'sent',
                messageId: 'verified_msg_7',
                attachedResume: true,
                fileName: 'Resume.pdf',
                sentAt: new Date(),
              });
              const err = new Error('Gmail timeout');
              err.statusCode = 504;
              err.code = 'GMAIL_TIMEOUT';
              throw err;
            }
            return {
              sent: true,
              messageId: `gmsg_${n}`,
              attachedResume: true,
              fileName: 'Resume.pdf',
              sentAt: new Date().toISOString(),
            };
          },
        }
      );

      assert.equal(first.status, EMAIL_OPERATION_STATUSES.COMPLETED_WITH_ERRORS);
      assert.equal(first.counts.sent, 7); // 1,2,4,5,8,9,10
      assert.equal(first.counts.aiFailed, 1); // #3
      assert.equal(first.counts.gmailFailed, 1); // #6
      assert.equal(first.counts.uncertain, 1); // #7
      assert.ok(backoffWaits.includes(200), 'Gemini Retry-After respected');
      assert.ok(backoffWaits.includes(300), 'Gmail Retry-After respected');

      // Now run CONCURRENT Retry Failed calls!
      pass = 2;
      const genCallsBeforeRetry = new Map(genCalls);
      const sendCallsBeforeRetry = new Map(sendCalls);

      const retryDeps = {
        ...models,
        sleepFn: async () => {},
        randomFn: () => 0,
        generateFn: async ({ recipientEmail }) => {
          genCalls.set(recipientEmail, (genCalls.get(recipientEmail) || 0) + 1);
          return {
            subject: `Retry generated for ${recipientEmail}`,
            body: `I am excited to apply (${recipientEmail}).`,
            warnings: [],
          };
        },
        sendFn: async ({ recipientEmail }) => {
          sendCalls.set(recipientEmail, (sendCalls.get(recipientEmail) || 0) + 1);
          return {
            sent: true,
            messageId: `gmsg_retry_${recipientEmail}`,
            attachedResume: true,
            fileName: 'Resume.pdf',
            sentAt: new Date().toISOString(),
          };
        },
      };

      const [r1, r2] = await Promise.all([
        retryFailedOperationRecipients({ userId: 'user_mix', operationId: op.operationId }, retryDeps),
        retryFailedOperationRecipients({ userId: 'user_mix', operationId: op.operationId }, retryDeps),
      ]);

      assert.equal(r1.status, EMAIL_OPERATION_STATUSES.COMPLETED);
      assert.equal(r2.counts.sent, 10);
      assert.equal(r2.counts.aiFailed, 0);
      assert.equal(r2.counts.gmailFailed, 0);
      assert.equal(r2.counts.uncertain, 0);

      // #3 (AI Failed) WAS regenerated once; #6 (Gmail Failed) REUSED content (0 new AI calls!)
      assert.equal(genCalls.get('hr3@mix3.com'), genCallsBeforeRetry.get('hr3@mix3.com') + 1);
      assert.equal(genCalls.get('hr6@mix6.com'), genCallsBeforeRetry.get('hr6@mix6.com'));
      // #7 (Uncertain -> verified sent) was NEVER resent!
      assert.equal(sendCalls.get('hr7@mix7.com'), sendCallsBeforeRetry.get('hr7@mix7.com'));
      // Already sent recipients (#1, #2, #4, #5, #8, #9, #10) were NEVER regenerated or resent!
      for (const n of [1, 2, 4, 5, 8, 9, 10]) {
        const email = `hr${n}@mix${n}.com`;
        assert.equal(genCalls.get(email), genCallsBeforeRetry.get(email));
        assert.equal(sendCalls.get(email), sendCallsBeforeRetry.get(email));
      }

      // Test restart recovery: expired 'generating' -> 'pending', expired 'sending' -> 'uncertain'!
      const past = new Date(Date.now() - 60_000);
      models.RecipientModel.rows.push(
        {
          operationId: op.operationId,
          userId: 'user_mix',
          recipientEmail: 'gen_stuck@mix.com',
          status: EMAIL_RECIPIENT_STATUSES.GENERATING,
          generationStatus: 'generating',
          leaseExpiresAt: past,
          idempotencyKey: 'key_gen_stuck',
          createdAt: new Date(),
        },
        {
          operationId: op.operationId,
          userId: 'user_mix',
          recipientEmail: 'send_stuck@mix.com',
          status: EMAIL_RECIPIENT_STATUSES.SENDING,
          sendStatus: 'sending',
          leaseExpiresAt: past,
          idempotencyKey: 'key_send_stuck',
          createdAt: new Date(),
        }
      );
      const recRes = await recoverInterruptedEmailOperations({ ...models });
      assert.equal(recRes.recoveredGenerating, 1);
      assert.equal(recRes.recoveredSendingToUncertain, 1);
      assert.equal(
        models.RecipientModel.rows.find((r) => r.recipientEmail === 'gen_stuck@mix.com').status,
        EMAIL_RECIPIENT_STATUSES.PENDING
      );
      assert.equal(
        models.RecipientModel.rows.find((r) => r.recipientEmail === 'send_stuck@mix.com').status,
        EMAIL_RECIPIENT_STATUSES.UNCERTAIN
      );
    })
  );
});
