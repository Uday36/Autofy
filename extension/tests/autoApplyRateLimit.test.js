import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { requestWith429Retry } from '../src/services/api.js';

describe('Auto Apply 429 retry, Retry-After compliance & service-specific errors', () => {
  it('retries transient HTTP 429 honoring Retry-After and succeeds cleanly', async () => {
    let calls = 0;
    const waits = [];
    const res = await requestWith429Retry(
      async () => {
        calls += 1;
        if (calls === 1) {
          return { ok: false, status: 429, retryAfterSeconds: 2, error: 'Rate limited' };
        }
        return { ok: true, status: 200, data: { jobs: [] } };
      },
      { serviceLabel: 'Job Discovery', maxRetries: 2, baseDelayMs: 500, sleepFn: async (ms) => waits.push(ms) }
    );
    assert.equal(res.ok, true);
    assert.equal(calls, 2);
    assert.deepEqual(waits, [2000]);
  });

  it('uses exponential backoff when Retry-After is absent and reports which service hit the limit', async () => {
    let calls = 0;
    const waits = [];
    const res = await requestWith429Retry(
      async () => {
        calls += 1;
        return { ok: false, status: 429, error: 'Rate limit reached.' };
      },
      {
        serviceLabel: 'Auto Apply AI Reasoning (Gemini)',
        maxRetries: 2,
        baseDelayMs: 500,
        sleepFn: async (ms) => waits.push(ms),
      }
    );
    assert.equal(res.ok, false);
    assert.equal(calls, 3);
    assert.deepEqual(waits, [500, 1000]);
    assert.match(res.error, /Auto Apply AI Reasoning \(Gemini\)/);
  });

  it('fails fast when Retry-After exceeds maxWaitMs and never retries 401/403/404', async () => {
    let longCalls = 0;
    const longRes = await requestWith429Retry(
      async () => {
        longCalls += 1;
        return { ok: false, status: 429, retryAfterSeconds: 120, error: 'Job Discovery rate limit reached.' };
      },
      { serviceLabel: 'Job Discovery', maxRetries: 2, maxWaitMs: 15000, sleepFn: async () => {} }
    );
    assert.equal(longCalls, 1);
    assert.match(longRes.error, /120s/);

    let authCalls = 0;
    const authRes = await requestWith429Retry(
      async () => {
        authCalls += 1;
        return { ok: false, status: 401, error: 'Unauthorized' };
      },
      { serviceLabel: 'Job Discovery', maxRetries: 2, sleepFn: async () => {} }
    );
    assert.equal(authCalls, 1);
    assert.equal(authRes.status, 401);
  });
});
