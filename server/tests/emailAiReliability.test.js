import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { RESUME_MIME_TYPES } from '../../shared/constants.js';
import { runGeminiApplicationEmail } from '../src/services/aiProviderService.js';
import { generateApplicationEmail } from '../src/services/applicationEmailService.js';

function makeJsonResponse(status, body, headers = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  const hdrs = new Map(
    Object.entries({ 'content-type': 'application/json', ...headers }).map(([k, v]) => [
      k.toLowerCase(),
      String(v),
    ])
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => hdrs.get(String(name || '').toLowerCase()) ?? null },
    text: async () => text,
    json: async () => JSON.parse(text),
    body: { cancel: () => {} },
  };
}

function makeGeminiOkPayload(jsonObj, finishReason = 'STOP') {
  return {
    candidates: [
      {
        finishReason,
        content: {
          parts: [{ text: JSON.stringify(jsonObj) }],
        },
      },
    ],
  };
}

const BASE_EMAIL_INPUT = {
  recipientEmail: 'hr@acme.example',
  jobTitle: 'Backend Developer',
  companyName: 'Acme Corp',
  jobDescription: 'Seeking a Node.js and MongoDB developer to build backend APIs.',
  snapshot: {
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    skills: ['Node.js', 'MongoDB'],
  },
};

const VALID_EMAIL_OBJ = {
  subject: 'Application for Backend Developer Position',
  body: 'Dear Hiring Team,\n\nI am interested in applying for the Backend Developer position at Acme Corp. I have built REST APIs using Node.js and MongoDB.\n\nThank you for your time.\n\nRegards,\nJane Doe',
  extractedJobTitle: 'Backend Developer',
  extractedCompanyName: 'Acme Corp',
  extractedRecipientEmails: ['hr@acme.example'],
  evidenceSources: ['profile.skills'],
  warnings: [],
};

describe('Auto Email AI reliability, parsing, validation & bounded retries', () => {
  it('succeeds on valid response and accepts >6 evidenceSources, >6 warnings, and null optional metadata', async () => {
    const res = await runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
      apiKey: 'fake-key',
      model: 'gemini-3.5-flash-lite',
      nodeEnv: 'production',
      retryDelayMs: 0,
      sleepFn: async () => {},
      fetchImpl: async () =>
        makeJsonResponse(
          200,
          makeGeminiOkPayload({
            subject: VALID_EMAIL_OBJ.subject,
            body: VALID_EMAIL_OBJ.body,
            extractedJobTitle: null,
            extractedCompanyName: null,
            extractedRecipientEmails: null,
            evidenceSources: [
              'resume.parsedData',
              'resume.rawText',
              'profile.skills',
              'profile.experience',
              'profile.internships',
              'profile.projects',
              'profile.education',
              'profile.certifications',
            ],
            warnings: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'],
          })
        ),
    });

    assert.equal(res.subject, VALID_EMAIL_OBJ.subject);
    assert.equal(res.body, VALID_EMAIL_OBJ.body);
    assert.equal(res.extractedJobTitle, '');
    assert.equal(res.extractedCompanyName, '');
    assert.deepEqual(res.extractedRecipientEmails, []);
    assert.equal(res.evidenceSources.length, 8);
    assert.equal(res.warnings.length, 8);
  });

  it('retries transient HTTP 503 and succeeds on recovery', async () => {
    let calls = 0;
    const waits = [];
    const res = await runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
      apiKey: 'fake-key',
      model: 'gemini-3.5-flash-lite',
      nodeEnv: 'production',
      retryDelayMs: 50,
      maxRetryDelayMs: 200,
      sleepFn: async (ms) => {
        waits.push(ms);
      },
      fetchImpl: async () => {
        calls += 1;
        if (calls < 3) {
          return makeJsonResponse(503, { error: { status: 'UNAVAILABLE', message: 'Overloaded' } });
        }
        return makeJsonResponse(200, makeGeminiOkPayload(VALID_EMAIL_OBJ));
      },
    });

    assert.equal(calls, 3);
    assert.equal(waits.length, 2);
    assert.ok(waits[1] >= waits[0]);
    assert.equal(res.subject, VALID_EMAIL_OBJ.subject);
  });

  it('exhausts bounded retries on persistent HTTP 503 with clear 503 AI_PROVIDER_ERROR', async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            calls += 1;
            return makeJsonResponse(503, { error: { status: 'UNAVAILABLE', message: 'Busy' } });
          },
        }),
      (err) =>
        err.statusCode === 503 &&
        err.code === 'AI_PROVIDER_ERROR' &&
        /temporarily overloaded/i.test(err.message)
    );
    assert.equal(calls, 3);
  });

  it('detects HTML responses (502/200) and never accepts HTML error pages as valid email output', async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            calls += 1;
            return makeJsonResponse(200, '<!DOCTYPE html><html><body>502 Bad Gateway</body></html>', {
              'content-type': 'text/html; charset=utf-8',
            });
          },
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE' && /HTML/i.test(err.message)
    );
    assert.equal(calls, 2);

    // HTML wrapped inside JSON body field must ALSO be rejected.
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          retryOnInvalidOutput: false,
          fetchImpl: async () =>
            makeJsonResponse(
              200,
              makeGeminiOkPayload({
                subject: 'Valid Subject',
                body: '<!doctype html><html><body>Upstream error page text long enough</body></html>',
              })
            ),
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });

  it('retries malformed JSON once and recovers, or fails clearly when truncated (MAX_TOKENS)', async () => {
    let calls = 0;
    const okRes = await runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
      apiKey: 'fake-key',
      model: 'gemini-3.5-flash-lite',
      nodeEnv: 'production',
      retryDelayMs: 0,
      sleepFn: async () => {},
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) {
          return makeJsonResponse(200, {
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{ "subject": "Oops' }] } }],
          });
        }
        return makeJsonResponse(200, makeGeminiOkPayload(VALID_EMAIL_OBJ));
      },
    });
    assert.equal(calls, 2);
    assert.equal(okRes.subject, VALID_EMAIL_OBJ.subject);

    let truncCalls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            truncCalls += 1;
            return makeJsonResponse(200, {
              candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"subject":"Cut' }] } }],
            });
          },
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE' && /cut off/i.test(err.message)
    );
    assert.equal(truncCalls, 2);
  });

  it('retries HTTP 429 rate limit honoring Retry-After and stops cleanly on exhaustion', async () => {
    const waits = [];
    let calls = 0;
    const res = await runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
      apiKey: 'fake-key',
      model: 'gemini-3.5-flash-lite',
      nodeEnv: 'production',
      retryDelayMs: 100,
      maxRetryDelayMs: 3000,
      sleepFn: async (ms) => waits.push(ms),
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) {
          return makeJsonResponse(429, { error: { status: 'RESOURCE_EXHAUSTED' } }, { 'retry-after': '1' });
        }
        return makeJsonResponse(200, makeGeminiOkPayload(VALID_EMAIL_OBJ));
      },
    });
    assert.equal(calls, 2);
    assert.equal(waits[0], 1000);
    assert.equal(res.subject, VALID_EMAIL_OBJ.subject);
  });

  it('rejects genuinely invalid AI output (short/missing body) and content blocks clearly', async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            calls += 1;
            return makeJsonResponse(200, makeGeminiOkPayload({ subject: 'Hello', body: 'Too short' }));
          },
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE' && /body/i.test(err.message)
    );
    assert.equal(calls, 2);

    let blockCalls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            blockCalls += 1;
            return makeJsonResponse(200, { promptFeedback: { blockReason: 'SAFETY' } });
          },
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_CONTENT_BLOCKED'
    );
    assert.equal(blockCalls, 1);
  });

  it('does not retry permanent errors (400, 401, 403, 404) or AbortError timeouts', async () => {
    for (const status of [400, 401, 403, 404]) {
      let calls = 0;
      await assert.rejects(() =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            calls += 1;
            return makeJsonResponse(status, { error: { message: 'Permanent failure' } });
          },
        })
      );
      assert.equal(calls, 1, `HTTP ${status} must not be retried`);
    }

    let timeoutCalls = 0;
    await assert.rejects(
      () =>
        runGeminiApplicationEmail(BASE_EMAIL_INPUT, {
          apiKey: 'fake-key',
          model: 'gemini-3.5-flash-lite',
          nodeEnv: 'production',
          retryDelayMs: 0,
          sleepFn: async () => {},
          fetchImpl: async () => {
            timeoutCalls += 1;
            const err = new Error('aborted');
            err.name = 'AbortError';
            throw err;
          },
        }),
      (err) => err.statusCode === 504 && err.code === 'AI_TIMEOUT'
    );
    assert.equal(timeoutCalls, 1);
  });

  it('passes remaining deadline budget and maxTransientRetries=0 to the single quality revision pass', async () => {
    const prev = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    const receivedOpts = [];
    try {
      let calls = 0;
      await generateApplicationEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          recipientEmail: 'hr@acme.example',
          jobTitle: 'Backend Developer',
          companyName: 'Acme Corp',
          jobDescription: 'Build Node.js and MongoDB APIs.',
        },
        {
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                personal: { fullName: 'Jane Doe', email: 'jane@example.com' },
                skills: { technical: ['Node.js', 'MongoDB'] },
              }),
            }),
          },
          ResumeModel: {
            findOne: () => ({
              select() { return this; },
              lean: async () => ({
                storedFileKey: 'gridfs:u/r.pdf',
                originalFileName: 'Jane.pdf',
                mimeType: RESUME_MIME_TYPES.PDF,
                rawText: 'Node.js MongoDB developer',
              }),
            }),
          },
          aiRunner: async (_args, opts) => {
            calls += 1;
            receivedOpts.push(opts);
            if (calls === 1) {
              return {
                subject: 'Application for Backend Developer',
                body: 'Dear Hiring Team, I am reaching out regarding the Backend Developer role. I know Node.js and MongoDB.',
              };
            }
            return {
              subject: VALID_EMAIL_OBJ.subject,
              body: VALID_EMAIL_OBJ.body,
            };
          },
        }
      );

      assert.equal(calls, 2);
      assert.equal(receivedOpts[0].totalTimeoutMs, 38000);
      assert.equal(receivedOpts[1].maxTransientRetries, 0);
      assert.equal(receivedOpts[1].retryOnInvalidOutput, false);
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', { value: prev, configurable: true });
    }
  });
});
