import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/config/db.js';
import { evaluateProductionReadiness, parseTrustProxy } from '../src/config/env.js';
import { deleteUserAccount, exportUserData } from '../src/services/accountService.js';
import { runGeminiApplicationAnswers } from '../src/services/aiProviderService.js';
import { deleteResumeFile, saveResumeFile } from '../src/services/storageService.js';

function createLeanQuery(value) {
  return {
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    select() {
      return this;
    },
    async lean() {
      return value;
    },
  };
}

describe('Priority 5 TRUST_PROXY & production env validation', () => {
  it('validates TRUST_PROXY safely and rejects boolean "true" or out-of-range values', () => {
    assert.equal(parseTrustProxy(undefined), false);
    assert.equal(parseTrustProxy(''), false);
    assert.equal(parseTrustProxy('false'), false);
    assert.equal(parseTrustProxy('0'), false);
    assert.equal(parseTrustProxy('1'), 1);
    assert.equal(parseTrustProxy('2'), 2);
    assert.throws(() => parseTrustProxy('true'), /exact integer hop count/i);
    assert.throws(() => parseTrustProxy('-1'));
    assert.throws(() => parseTrustProxy('11'));
    assert.throws(() => parseTrustProxy('invalid'));
  });

  it('rejects localhost CLIENT_ORIGIN and warns on incomplete integrations in production', () => {
    const devResult = evaluateProductionReadiness({ nodeEnv: 'development' });
    assert.deepEqual(devResult, { fatalErrors: [], warnings: [] });

    const prodBad = evaluateProductionReadiness({
      nodeEnv: 'production',
      isMongoConfigured: false,
      isTokenAuthConfigured: false,
      resumeStorageProvider: 'local',
      isR2Configured: false,
      clientOrigins: ['http://localhost:5173'],
      isGoogleAuthConfigured: false,
      isEmailOtpConfigured: true,
      emailFrom: 'Autofy <noreply@your-verified-domain.com>',
      isAiAnalysisConfigured: false,
      trustProxy: false,
    });
    assert.equal(prodBad.fatalErrors.length, 4);
    assert.equal(prodBad.warnings.length, 4);

    const prodGood = evaluateProductionReadiness({
      nodeEnv: 'production',
      isMongoConfigured: true,
      isTokenAuthConfigured: true,
      resumeStorageProvider: 'gridfs',
      isR2Configured: false,
      clientOrigins: ['chrome-extension://abcdefghijklmnopabcdefghijklmnop'],
      isGoogleAuthConfigured: true,
      isEmailOtpConfigured: true,
      emailFrom: 'Autofy <noreply@autofy.example>',
      isAiAnalysisConfigured: true,
      trustProxy: 1,
    });
    assert.deepEqual(prodGood, { fatalErrors: [], warnings: [] });
  });
});

describe('Priority 5 health probes, trust proxy & X-Request-Id', () => {
  it('serves /api/health, /api/health/live (200), /api/health/ready (503 when disconnected), and X-Request-Id', async () => {
    const app = createApp({ trustProxy: 1 });
    assert.equal(app.get('trust proxy'), 1);

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;

    try {
      const healthRes = await fetch(`${base}/api/health`);
      assert.equal(healthRes.status, 200);
      assert.ok(healthRes.headers.get('x-request-id'));

      const liveRes = await fetch(`${base}/api/health/live`, {
        headers: { 'X-Request-Id': 'req-test-123456' },
      });
      assert.equal(liveRes.status, 200);
      assert.equal(liveRes.headers.get('x-request-id'), 'req-test-123456');
      const liveBody = await liveRes.json();
      assert.equal(liveBody.check, 'live');

      // Unsafe incoming header must be replaced by a generated UUID.
      const unsafeReqIdRes = await fetch(`${base}/api/health/live`, {
        headers: { 'X-Request-Id': 'bad id with spaces!' },
      });
      assert.notEqual(unsafeReqIdRes.headers.get('x-request-id'), 'bad id with spaces!');

      const readyRes = await fetch(`${base}/api/health/ready`);
      assert.equal(readyRes.status, 503);
      const readyBody = await readyRes.json();
      assert.equal(readyBody.check, 'ready');
      assert.equal(readyBody.status, 'degraded');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

describe('Priority 5 Gemini bounded transient retry', () => {
  const baseInput = {
    questions: [{ fieldId: 'q1', label: 'What are your strengths?', fieldType: 'textarea' }],
    snapshot: { fullName: 'Jane', skills: ['Node.js'], experience: [], projects: [], education: [] },
    jobContext: { companyName: 'Acme', jobTitle: 'Engineer', jobDescription: 'Node.js APIs' },
    relevantMemoriesByField: {},
  };

  it('retries exactly once on transient 503/network errors and never retries 404/400/429/403', async () => {
    const okPayload = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  answers: [
                    {
                      fieldId: 'q1',
                      status: 'ready',
                      answer: 'Strong Node.js fundamentals.',
                      confidence: 0.9,
                      evidenceSources: ['profile.skills'],
                    },
                  ],
                }),
              },
            ],
          },
        },
      ],
    };

    // 503 -> 200 succeeds on retry #1 (2 total calls).
    let calls = 0;
    const retried503 = await runGeminiApplicationAnswers(baseInput, {
      apiKey: 'fake-key',
      model: 'gemini-3.5-flash-lite',
      nodeEnv: 'production',
      retryDelayMs: 0,
      sleepFn: async () => {},
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) return { ok: false, status: 503, text: async () => 'unavailable' };
        return { ok: true, status: 200, json: async () => okPayload };
      },
    });
    assert.equal(calls, 2);
    assert.equal(retried503.answers[0].status, 'ready');

    // Network error -> 200 succeeds on retry #1 (2 total calls).
    let netCalls = 0;
    await runGeminiApplicationAnswers(baseInput, {
      apiKey: 'fake-key',
      model: 'gemini-3.5-flash-lite',
      nodeEnv: 'production',
      retryDelayMs: 0,
      sleepFn: async () => {},
      fetchImpl: async () => {
        netCalls += 1;
        if (netCalls === 1) throw new TypeError('fetch failed');
        return { ok: true, status: 200, json: async () => okPayload };
      },
    });
    assert.equal(netCalls, 2);

    // Persistent 503 stops after 2 total attempts (max 1 retry).
    let persistCalls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationAnswers(baseInput, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            persistCalls += 1;
            return { ok: false, status: 503 };
          },
        }),
      (err) => err.code === 'AI_PROVIDER_ERROR'
    );
    assert.equal(persistCalls, 2);

    // 404 / 429 / 403 / 400 never retry (1 call only).
    for (const status of [404, 429, 403, 400]) {
      let statusCalls = 0;
      await assert.rejects(() =>
        runGeminiApplicationAnswers(baseInput, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            statusCalls += 1;
            return { ok: false, status };
          },
        })
      );
      assert.equal(statusCalls, 1, `Status ${status} must not be retried`);
    }
  });
});

describe('Priority 13 MongoDB cold-start connection hardening', () => {
  it('uses a 15s serverSelectionTimeoutMS and retries once on transient failure without leaking URIs', async () => {
    const calls = [];
    let attempt = 0;
    const okResult = await connectDatabase({
      config: { isMongoConfigured: true, mongoUri: 'mongodb+srv://user:supersecret@cluster.example/autofy' },
      connectFn: async (uri, opts) => {
        calls.push(opts);
        attempt += 1;
        if (attempt === 1) {
          throw new Error(`Server selection timed out for ${uri}`);
        }
      },
      getReadyState: () => 1,
      sleepFn: async () => {},
      retryDelayMs: 0,
    });
    assert.equal(okResult.connected, true);
    assert.equal(okResult.status, 'connected');
    assert.equal(calls.length, 2);
    assert.equal(calls[0].serverSelectionTimeoutMS, 15000);

    const origErr = console.error;
    const logged = [];
    console.error = (...args) => logged.push(args.join(' '));
    try {
      const failResult = await connectDatabase({
        config: { isMongoConfigured: true, mongoUri: 'mongodb+srv://user:supersecret@cluster.example/autofy' },
        connectFn: async (uri) => {
          throw new Error(`Failed ${uri}`);
        },
        getReadyState: () => 0,
        sleepFn: async () => {},
        retryDelayMs: 0,
      });
      assert.equal(failResult.connected, false);
      assert.equal(failResult.status, 'disconnected');
      assert.equal(logged.some((line) => line.includes('supersecret')), false);
      assert.equal(logged.some((line) => line.includes('[REDACTED_MONGODB_URI]')), true);
    } finally {
      console.error = origErr;
    }
  });
});

describe('Priority 5 exportVersion, deletion ordering & empty dir cleanup', () => {
  it('adds exportVersion 1.0 and deletes DB records before private storage file', async () => {
    const hasOwn = Object.prototype.hasOwnProperty.call(mongoose.connection, 'readyState');
    const desc = hasOwn ? Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState') : null;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const exported = await exportUserData(
        { userId: 'u1' },
        {
          UserModel: { findById: () => createLeanQuery({ _id: 'u1', email: 'jane@example.com', status: 'active' }) },
          ProfileModel: { findOne: () => createLeanQuery(null) },
          ResumeModel: { findOne: () => createLeanQuery(null) },
          AnalysisModel: { find: () => createLeanQuery([]) },
          OptimizedModel: { find: () => createLeanQuery([]) },
          CoverLetterModel: { find: () => createLeanQuery([]) },
          AnswerMemoryModel: { find: () => createLeanQuery([]) },
          PersonalQuestionModel: { find: () => createLeanQuery([]) },
          PersonalAnswerModel: { find: () => createLeanQuery([]) },
          QuestionAnswerLinkModel: { find: () => createLeanQuery([]) },
          AutomationTaskModel: { find: () => createLeanQuery([]) },
        }
      );
      assert.equal(exported.exportVersion, '1.0');

      const order = [];
      const makeModel = (label) => ({
        async deleteMany() {
          order.push(label);
          return { deletedCount: 1 };
        },
        async deleteOne() {
          order.push(label);
          return { deletedCount: 1 };
        },
      });

      const res = await deleteUserAccount(
        { userId: 'u1' },
        {
          UserModel: {
            findById: () => createLeanQuery({ _id: 'u1', email: 'jane@example.com' }),
            deleteOne: makeModel('user').deleteOne,
          },
          ResumeModel: {
            findOne: () => createLeanQuery({ storedFileKey: '507f1f77bcf86cd799439011/file.pdf' }),
            deleteMany: makeModel('resume').deleteMany,
          },
          SessionModel: makeModel('session'),
          OtpModel: makeModel('otp'),
          ProfileModel: makeModel('profile'),
          AnalysisModel: makeModel('analysis'),
          OptimizedModel: makeModel('optimized'),
          CoverLetterModel: makeModel('coverLetter'),
          AnswerMemoryModel: makeModel('answerMemory'),
          PersonalQuestionModel: makeModel('personalQuestion'),
          PersonalAnswerModel: makeModel('personalAnswer'),
          QuestionAnswerLinkModel: makeModel('questionAnswerLink'),
          AutomationTaskModel: makeModel('automationTask'),
          EmailSendRecordModel: makeModel('emailSendRecord'),
          deleteFile: async () => {
            order.push('file');
            throw new Error('transient disk error must not undo completed DB delete');
          },
        }
      );
      assert.equal(res.deleted, true);
      assert.equal(order.at(-1), 'file');
      assert.equal(order.includes('user'), true);
      assert.ok(order.indexOf('user') < order.indexOf('file'));
    } finally {
      if (hasOwn && desc) {
        Object.defineProperty(mongoose.connection, 'readyState', desc);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  it('removes empty per-user directory after deleting the last local resume file', async () => {
    const tmpBase = await fsp.mkdtemp(path.join(os.tmpdir(), 'autofy-p5-'));
    const userId = '507f1f77bcf86cd799439011';
    try {
      const { storageKey } = await saveResumeFile(
        { userId, extension: 'pdf', buffer: Buffer.from('%PDF-1.4 test') },
        { baseDir: tmpBase, provider: 'local' }
      );
      const userDir = path.join(tmpBase, userId);
      assert.equal((await fsp.stat(userDir)).isDirectory(), true);

      await deleteResumeFile(storageKey, { baseDir: tmpBase });
      await assert.rejects(() => fsp.stat(userDir), { code: 'ENOENT' });
    } finally {
      await fsp.rm(tmpBase, { recursive: true, force: true });
    }
  });
});
