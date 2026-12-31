import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  TAB_STATES_STORAGE_KEY,
  TAB_UI_STATES_STORAGE_KEY,
  clearAllTabStates,
  clearTabState,
  loadTabState,
  loadTabUiState,
  saveTabState,
  saveTabUiState,
} from '../src/services/tabStateStore.js';
import {
  generateApplicationEmail,
  sendGmailEmail,
} from '../src/services/api.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function makeFakeStorage() {
  const data = new Map();
  return {
    async get(key) {
      return { [key]: data.get(key) };
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) {
        data.set(k, structuredClone(v));
      }
    },
    async remove(key) {
      data.delete(key);
    },
  };
}

function makeFakeAuthChrome() {
  const sessionData = new Map();
  const localData = new Map([
    [
      'fillo_auth_session',
      {
        accessToken: 'fake_access_token',
        refreshToken: 'fake_refresh_token',
        accessTokenExpiresAt: Date.now() + 3600_000,
        user: { id: 'u1', email: 'test@example.com' },
      },
    ],
  ]);
  const makeArea = (m) => ({
    async get(key) {
      return { [key]: m.get(key) };
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) m.set(k, structuredClone(v));
    },
    async remove(key) {
      m.delete(key);
    },
  });
  return { storage: { session: makeArea(sessionData), local: makeArea(localData) } };
}

describe('Per-tab UI state isolation across 5 browser tabs', () => {
  it('maintains independent screen state per tab, leaves new tabs on Home, and avoids cross-tab/SW clobbering', async () => {
    const chromeApi = { storage: { session: makeFakeStorage(), local: makeFakeStorage() } };
    await clearAllTabStates({ chromeApi });

    // Concurrent saves across 4 tabs must NOT overwrite each other!
    await Promise.all([
      saveTabUiState(
        1,
        { activeView: 'fill', homeFeature: 'email' },
        { userId: 'u1', url: 'https://mail.google.com/mail/u/0/', chromeApi }
      ),
      saveTabUiState(
        2,
        { activeView: 'fill', homeFeature: 'apply' },
        { userId: 'u1', url: 'https://www.linkedin.com/jobs/', chromeApi }
      ),
      saveTabUiState(
        3,
        { activeView: 'fill', homeFeature: 'fill', selectedJob: { title: 'Backend Dev' } },
        { userId: 'u1', url: 'https://boards.greenhouse.io/acme/1', chromeApi }
      ),
      saveTabUiState(
        4,
        { activeView: 'fill', homeFeature: 'fill', selectedJob: { title: 'Frontend Dev' } },
        { userId: 'u1', url: 'https://jobs.lever.co/beta/2', chromeApi }
      ),
    ]);

    // Separate SW detection write on Tab 1 must NEVER overwrite Tab 1's UI screen!
    await saveTabState(1, { url: 'https://www.linkedin.com/jobs/search/', detection: { ok: true } }, { chromeApi });
    assert.notEqual(TAB_STATES_STORAGE_KEY, TAB_UI_STATES_STORAGE_KEY);

    // Tab 5 (genuinely new tab) has NO saved UI state -> defaults to Home!
    assert.equal(await loadTabUiState(5, { userId: 'u1', currentUrl: 'https://chatgpt.com/', chromeApi }), null);

    // Verify all 4 existing tabs restore their exact screens independently.
    const t1 = await loadTabUiState(1, { userId: 'u1', currentUrl: 'https://www.linkedin.com/jobs/search/', chromeApi });
    const t2 = await loadTabUiState(2, { userId: 'u1', currentUrl: 'https://www.linkedin.com/jobs/', chromeApi });
    const t3 = await loadTabUiState(3, { userId: 'u1', currentUrl: 'https://boards.greenhouse.io/acme/1', chromeApi });
    const t4 = await loadTabUiState(4, { userId: 'u1', currentUrl: 'https://jobs.lever.co/beta/2', chromeApi });

    assert.equal(t1.homeFeature, 'email');
    assert.equal(t2.homeFeature, 'apply');
    assert.equal(t3.homeFeature, 'fill');
    assert.equal(t3.selectedJob.title, 'Backend Dev');
    assert.equal(t4.homeFeature, 'fill');
    assert.equal(t4.selectedJob.title, 'Frontend Dev');

    // Different account must NOT inherit Tab 1's Auto Email state!
    assert.equal(await loadTabUiState(1, { userId: 'u2', currentUrl: 'https://www.linkedin.com/jobs/search/', chromeApi }), null);

    // Cross-origin navigation resets auto-detected 'found'/'job' back to Home, keeps explicit 'email'/'apply'.
    await saveTabUiState(
      6,
      { activeView: 'fill', homeFeature: 'found', selectedJob: { title: 'Old Job' } },
      { userId: 'u1', url: 'https://boards.greenhouse.io/acme/9', chromeApi }
    );
    const t6Moved = await loadTabUiState(6, { userId: 'u1', currentUrl: 'https://chatgpt.com/', chromeApi });
    assert.equal(t6Moved.homeFeature, null);
    assert.equal(t6Moved.selectedJob, null);

    // Closing Tab 3 cleans up only Tab 3; Tab 1, 2, 4 stay intact.
    await clearTabState(3, { chromeApi });
    assert.equal(await loadTabState(3, '', { chromeApi }), null);
    assert.equal(await loadTabUiState(3, { userId: 'u1', chromeApi }), null);
    assert.equal((await loadTabUiState(1, { userId: 'u1', chromeApi }))?.homeFeature, 'email');
    assert.equal((await loadTabUiState(2, { userId: 'u1', chromeApi }))?.homeFeature, 'apply');
    assert.equal((await loadTabUiState(4, { userId: 'u1', chromeApi }))?.homeFeature, 'fill');
  });

  it('wires per-tab UI state keys, hydration gate, onCreated cleanup, and AutoEmailScreen duplicate-generate guard', () => {
    const appSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/App.jsx'), 'utf8');
    const emailSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/email/AutoEmailScreen.jsx'), 'utf8');

    assert.match(appSrc, /loadTabUiState/);
    assert.match(appSrc, /saveTabUiState/);
    assert.match(appSrc, /clearTabUiState/);
    assert.match(appSrc, /clearAllTabUiStates/);
    assert.match(appSrc, /chrome\.tabs\?\.onCreated/);
    assert.match(appSrc, /key=\{`home-\$\{activeTabId/);
    assert.match(appSrc, /key=\{`fill-\$\{activeTabId/);
    assert.match(appSrc, /key=\{`email-\$\{activeTabId/);
    assert.match(appSrc, /key=\{`apply-\$\{activeTabId/);
    assert.match(emailSrc, /generatingRef/);
  });
});

describe('Frontend Auto Email API error mapping & retry boundaries', () => {
  it('retries HTML 502 proxy errors once cleanly, distinguishes malformed JSON, and never retries AI_INVALID_RESPONSE or sendGmailEmail', async () => {
    const prevChrome = globalThis.chrome;
    const prevFetch = globalThis.fetch;
    globalThis.chrome = makeFakeAuthChrome();

    try {
      // 1. HTML 502 -> 200 JSON succeeds on single retry!
      let calls = 0;
      globalThis.fetch = async () => {
        calls += 1;
        if (calls === 1) {
          return new Response('<html>502 Bad Gateway</html>', {
            status: 502,
            headers: { 'content-type': 'text/html' },
          });
        }
        return new Response(JSON.stringify({ ok: true, subject: 'Hi', body: 'Hello there from retry.' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      };
      const recovered = await generateApplicationEmail({ jobDescription: 'Node.js role' });
      assert.equal(recovered.ok, true);
      assert.equal(calls, 2);

      // 2. Persistent HTML 502 -> friendly SERVER_UNAVAILABLE message (not "Unexpected response format")
      let persistCalls = 0;
      globalThis.fetch = async () => {
        persistCalls += 1;
        return new Response('<html>502 Bad Gateway</html>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        });
      };
      const htmlFail = await generateApplicationEmail({ jobDescription: 'Node.js role' });
      assert.equal(htmlFail.ok, false);
      assert.equal(htmlFail.code, 'SERVER_UNAVAILABLE');
      assert.match(htmlFail.error, /temporarily unavailable|waking up/i);
      assert.equal(persistCalls, 2);

      // 3. Malformed JSON on application/json -> MALFORMED_JSON_RESPONSE (not "Unable to reach the server")
      globalThis.fetch = async () =>
        new Response('{ broken json', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      const badJson = await generateApplicationEmail({ jobDescription: 'Node.js role' });
      assert.equal(badJson.ok, false);
      assert.equal(badJson.code, 'MALFORMED_JSON_RESPONSE');
      assert.match(badJson.error, /malformed json/i);

      // 4. Backend JSON 502 AI_INVALID_RESPONSE / 503 AI_PROVIDER_ERROR must NOT double-retry from client!
      let aiErrCalls = 0;
      globalThis.fetch = async () => {
        aiErrCalls += 1;
        return new Response(
          JSON.stringify({ error: 'AI output failed validation (body).', code: 'AI_INVALID_RESPONSE' }),
          { status: 502, headers: { 'content-type': 'application/json' } }
        );
      };
      const aiErr = await generateApplicationEmail({ jobDescription: 'Node.js role' });
      assert.equal(aiErr.ok, false);
      assert.equal(aiErr.code, 'AI_INVALID_RESPONSE');
      assert.equal(aiErrCalls, 1);

      // 5. sendGmailEmail MUST NEVER auto-retry (zero duplicate email send risk!).
      let sendCalls = 0;
      globalThis.fetch = async () => {
        sendCalls += 1;
        return new Response('<html>502 Bad Gateway</html>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        });
      };
      const sendFail = await sendGmailEmail({
        recipientEmail: 'hr@example.com',
        subject: 'Hello',
        body: 'Body text',
      });
      assert.equal(sendFail.ok, false);
      assert.equal(sendCalls, 1);
    } finally {
      globalThis.chrome = prevChrome;
      globalThis.fetch = prevFetch;
    }
  });
});
