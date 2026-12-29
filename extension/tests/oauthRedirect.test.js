import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../shared/constants.js';
import {
  GMAIL_SEND_SCOPE,
  __resetGmailTokenCacheForTests,
  connectGmailWithPkce,
  getGmailTokenStatus,
  invalidateGmailToken,
  requestGmailSendToken,
} from '../src/services/gmailAuth.js';
import {
  __resetOAuthFlowManagerForTests,
  runManagedWebAuthFlow,
} from '../src/services/oauthFlowManager.js';
import { startGoogleSignIn } from '../src/services/googleAuth.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');
const originalChrome = globalThis.chrome;

const TEST_EXT_ID = 'dffcbapgnplmdaalbgegmljbjhcdehnf';
const TEST_CLIENT_ID = '1234567890-test.apps.googleusercontent.com';

function installChromeIdentityStub(launchHandler) {
  const redirectPathCalls = [];
  globalThis.chrome = {
    identity: {
      getRedirectURL(routePath = '') {
        redirectPathCalls.push(routePath);
        const clean = String(routePath).replace(/^\/+/, '');
        return `https://${TEST_EXT_ID}.chromiumapp.org/${clean}`;
      },
      launchWebAuthFlow: launchHandler,
    },
  };
  return redirectPathCalls;
}

afterEach(() => {
  __resetGmailTokenCacheForTests();
  if (originalChrome === undefined) {
    delete globalThis.chrome;
  } else {
    globalThis.chrome = originalChrome;
  }
});

describe('Google OAuth & Gmail send redirect URI consistency and token reuse', () => {
  it('uses the single shared GOOGLE_OAUTH_REDIRECT_PATH ("google") in both auth modules', () => {
    assert.equal(GOOGLE_OAUTH_REDIRECT_PATH, 'google');
    const googleSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/services/googleAuth.js'), 'utf8');
    const gmailSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/services/gmailAuth.js'), 'utf8');

    assert.match(googleSrc, /getRedirectURL\(GOOGLE_OAUTH_REDIRECT_PATH\)/);
    assert.match(gmailSrc, /getRedirectURL\(GOOGLE_OAUTH_REDIRECT_PATH\)/);
    assert.doesNotMatch(gmailSrc, /getRedirectURL\('gmail'\)/);
  });

  it('sends the registered /google redirect URI with PKCE for Google Sign-In', async () => {
    let capturedAuthUrl = null;
    let exchangedPayload = null;
    const expectedRedirect = `https://${TEST_EXT_ID}.chromiumapp.org/google`;

    const paths = installChromeIdentityStub(async ({ url, interactive }) => {
      assert.equal(interactive, true);
      capturedAuthUrl = new URL(url);
      const state = capturedAuthUrl.searchParams.get('state');
      return `${expectedRedirect}?code=auth_code_123456&state=${encodeURIComponent(state)}`;
    });

    const result = await startGoogleSignIn({
      clientId: TEST_CLIENT_ID,
      exchangeCode: async (payload) => {
        exchangedPayload = payload;
        return { ok: true, data: { user: { id: 'u1', email: 'test@example.com' } } };
      },
    });

    assert.equal(result.ok, true);
    assert.deepEqual(paths, ['google']);
    assert.equal(capturedAuthUrl.origin, 'https://accounts.google.com');
    assert.equal(capturedAuthUrl.searchParams.get('client_id'), TEST_CLIENT_ID);
    assert.equal(capturedAuthUrl.searchParams.get('redirect_uri'), expectedRedirect);
    assert.equal(capturedAuthUrl.searchParams.get('response_type'), 'code');
    assert.equal(capturedAuthUrl.searchParams.get('scope'), 'openid email profile');
    assert.equal(capturedAuthUrl.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(capturedAuthUrl.searchParams.get('code_challenge'));
    assert.equal(exchangedPayload.redirectUri, expectedRedirect);
    assert.equal(exchangedPayload.code, 'auth_code_123456');
    assert.ok(exchangedPayload.codeVerifier);
  });

  it('authorizes interactively once, reuses cached token with zero popups, and renews silently after expiry', async () => {
    const expectedRedirect = `https://${TEST_EXT_ID}.chromiumapp.org/google`;
    const calls = [];
    let currentTime = 1_000_000;

    installChromeIdentityStub(async ({ url, interactive }) => {
      const parsed = new URL(url);
      const state = parsed.searchParams.get('state');
      const prompt = parsed.searchParams.get('prompt');
      calls.push({ interactive, prompt, scope: parsed.searchParams.get('scope') });

      // First silent probe fails (never connected) -> triggers interactive flow once.
      if (calls.length === 1) {
        return `${expectedRedirect}#error=interaction_required`;
      }
      // First interactive grant succeeds for 3600s.
      if (calls.length === 2) {
        return `${expectedRedirect}#access_token=tok_initial&scope=${encodeURIComponent(GMAIL_SEND_SCOPE)}&expires_in=3600&state=${encodeURIComponent(state)}`;
      }
      // Silent renewal after expiry succeeds with zero popup.
      return `${expectedRedirect}#access_token=tok_renewed&scope=${encodeURIComponent(GMAIL_SEND_SCOPE)}&expires_in=3600&state=${encodeURIComponent(state)}`;
    });

    const first = await requestGmailSendToken({
      userId: 'user_a',
      clientId: TEST_CLIENT_ID,
      now: () => currentTime,
    });
    assert.equal(first.ok, true);
    assert.equal(first.source, 'interactive');
    assert.equal(first.accessToken, 'tok_initial');
    assert.deepEqual(calls.map((c) => c.interactive), [false, true]);
    assert.equal(calls[0].prompt, 'none');
    assert.equal(calls[1].prompt, null); // no forced prompt=consent!
    assert.equal(calls[1].scope, GMAIL_SEND_SCOPE);

    // Status exposes NO raw token.
    const status = getGmailTokenStatus('user_a', currentTime + 10_000);
    assert.equal(status.connected, true);
    assert.equal('accessToken' in status, false);

    // Second send within expiry window MUST reuse cache with zero OAuth calls!
    currentTime += 600_000;
    const second = await requestGmailSendToken({
      userId: 'user_a',
      clientId: TEST_CLIENT_ID,
      now: () => currentTime,
    });
    assert.equal(second.ok, true);
    assert.equal(second.source, 'cache');
    assert.equal(second.accessToken, 'tok_initial');
    assert.equal(calls.length, 2);

    // Different Autofy user MUST NOT inherit user_a's cached Gmail token!
    assert.equal(getGmailTokenStatus('user_b', currentTime).connected, false);

    // After token expires, silent non-interactive renewal runs without opening interactive login.
    currentTime += 3_600_000;
    const renewed = await requestGmailSendToken({
      userId: 'user_a',
      clientId: TEST_CLIENT_ID,
      now: () => currentTime,
    });
    assert.equal(renewed.ok, true);
    assert.equal(renewed.source, 'silent');
    assert.equal(renewed.accessToken, 'tok_renewed');
    assert.equal(calls.length, 3);
    assert.equal(calls[2].interactive, false);
    assert.equal(calls[2].prompt, 'none');
  });

  it('deduplicates simultaneous OAuth requests so only one window opens', async () => {
    const expectedRedirect = `https://${TEST_EXT_ID}.chromiumapp.org/google`;
    let interactiveCalls = 0;

    installChromeIdentityStub(async ({ url, interactive }) => {
      const state = new URL(url).searchParams.get('state');
      if (!interactive) return `${expectedRedirect}#error=interaction_required`;
      interactiveCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 25));
      return `${expectedRedirect}#access_token=tok_shared&scope=${encodeURIComponent(GMAIL_SEND_SCOPE)}&expires_in=3600&state=${encodeURIComponent(state)}`;
    });

    const [r1, r2, r3] = await Promise.all([
      requestGmailSendToken({ userId: 'u_conc', clientId: TEST_CLIENT_ID }),
      requestGmailSendToken({ userId: 'u_conc', clientId: TEST_CLIENT_ID }),
      requestGmailSendToken({ userId: 'u_conc', clientId: TEST_CLIENT_ID }),
    ]);

    assert.equal(interactiveCalls, 1);
    assert.equal(r1.accessToken, 'tok_shared');
    assert.equal(r2.accessToken, 'tok_shared');
    assert.equal(r3.accessToken, 'tok_shared');
  });

  it('handles missing gmail.send scope, revoked permission, and redirect_uri_mismatch cleanly', async () => {
    const expectedRedirect = `https://${TEST_EXT_ID}.chromiumapp.org/google`;

    // Silent token lacks gmail.send scope -> forces interactive consent once -> rejects if still missing.
    const promptsSeen = [];
    installChromeIdentityStub(async ({ url, interactive }) => {
      const parsed = new URL(url);
      promptsSeen.push({ interactive, prompt: parsed.searchParams.get('prompt') });
      const state = parsed.searchParams.get('state');
      return `${expectedRedirect}#access_token=tok_wrong_scope&scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fgmail.compose&state=${encodeURIComponent(state)}`;
    });
    const missingScope = await requestGmailSendToken({ userId: 'u_scope', clientId: TEST_CLIENT_ID });
    assert.equal(missingScope.ok, false);
    assert.equal(missingScope.code, 'MISSING_GMAIL_SEND_SCOPE');
    assert.deepEqual(promptsSeen, [
      { interactive: false, prompt: 'none' },
      { interactive: true, prompt: 'consent' },
    ]);

    // Revoked / denied authorization surfaces clear Test users guidance and clears cache.
    __resetGmailTokenCacheForTests();
    invalidateGmailToken('u_scope');
    installChromeIdentityStub(async ({ interactive }) => {
      if (!interactive) return `${expectedRedirect}#error=interaction_required`;
      return `${expectedRedirect}#error=access_denied`;
    });
    const denied = await requestGmailSendToken({ userId: 'u_revoked', clientId: TEST_CLIENT_ID });
    assert.equal(denied.ok, false);
    assert.match(denied.error, /Test users/i);

    // redirect_uri_mismatch fails fast without redundant interactive prompt.
    installChromeIdentityStub(async () => `${expectedRedirect}?error=redirect_uri_mismatch`);
    const loginErr = await startGoogleSignIn({ clientId: TEST_CLIENT_ID });
    assert.equal(loginErr.ok, false);
    assert.match(loginErr.error, new RegExp(expectedRedirect.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    installChromeIdentityStub(async () => `${expectedRedirect}#error=redirect_uri_mismatch`);
    const gmailErr = await requestGmailSendToken({ userId: 'u_redir', clientId: TEST_CLIENT_ID });
    assert.equal(gmailErr.ok, false);
    assert.match(gmailErr.error, new RegExp(expectedRedirect.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  });

  it('prevents "Only one web auth flow is allowed at a time." via global mutex, stale-lease recovery, and settle retry', async () => {
    __resetOAuthFlowManagerForTests();
    const store = new Map();
    const sessionArea = {
      async get(key) {
        return store.has(key) ? { [key]: store.get(key) } : {};
      },
      async set(obj) {
        for (const [k, v] of Object.entries(obj)) store.set(k, v);
      },
      async remove(key) {
        store.delete(key);
      },
    };

    // 1. Concurrent same-flow calls share one flow; different flow fails cleanly instead of colliding.
    let launches = 0;
    const identityApi = {
      launchWebAuthFlow: async () => {
        launches += 1;
        await new Promise((r) => setTimeout(r, 25));
        return 'https://example.chromiumapp.org/google?ok=1';
      },
    };
    const p1 = runManagedWebAuthFlow({
      url: 'https://accounts.google.com/o/oauth2/v2/auth',
      flowKey: 'gmail_connect_pkce',
      identityApi,
      storageArea: sessionArea,
    });
    const p2 = runManagedWebAuthFlow({
      url: 'https://accounts.google.com/o/oauth2/v2/auth',
      flowKey: 'gmail_connect_pkce',
      identityApi,
      storageArea: sessionArea,
    });
    await assert.rejects(
      () =>
        runManagedWebAuthFlow({
          url: 'https://accounts.google.com/o/oauth2/v2/auth',
          flowKey: 'google_sign_in',
          identityApi,
          storageArea: sessionArea,
        }),
      (err) => err.code === 'OAUTH_FLOW_IN_PROGRESS'
    );
    const [r1, r2] = await Promise.all([p1, p2]);
    assert.equal(launches, 1);
    assert.equal(r1, r2);
    assert.equal(store.size, 0); // Lock released cleanly.

    // 2. Stale lease from a crashed/restarted service worker auto-expires cleanly.
    store.set('autofy_oauth_flow_lock_v1', {
      flowKey: 'old',
      ownerId: 'dead_owner',
      startedAt: 1000,
      expiresAt: 2000,
    });
    const afterStale = await runManagedWebAuthFlow({
      url: 'https://accounts.google.com/o/oauth2/v2/auth',
      flowKey: 'gmail_connect_pkce',
      identityApi: { launchWebAuthFlow: async () => 'https://example.chromiumapp.org/google?ok=2' },
      storageArea: sessionArea,
      now: () => 5000,
    });
    assert.match(afterStale, /ok=2/);

    // 3. Single settle retry recovers when Chrome briefly reports "Only one web auth flow is allowed at a time."
    let attempts = 0;
    const recovered = await runManagedWebAuthFlow({
      url: 'https://accounts.google.com/o/oauth2/v2/auth',
      flowKey: 'gmail_interactive_u1',
      identityApi: {
        launchWebAuthFlow: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error('Only one web auth flow is allowed at a time.');
          return 'https://example.chromiumapp.org/google?ok=3';
        },
      },
      storageArea: sessionArea,
      sleep: async () => {},
    });
    assert.equal(attempts, 2);
    assert.match(recovered, /ok=3/);

    // 4. Persistent one-time PKCE Gmail connection requests offline code & returns zero raw tokens.
    let pkceUrl = null;
    const pkceRes = await connectGmailWithPkce({
      clientId: TEST_CLIENT_ID,
      identityApi: {
        getRedirectURL: () => `https://${TEST_EXT_ID}.chromiumapp.org/google`,
        launchWebAuthFlow: async ({ url }) => {
          pkceUrl = new URL(url);
          const state = pkceUrl.searchParams.get('state');
          return `https://${TEST_EXT_ID}.chromiumapp.org/google?code=pkce_code_123456&state=${encodeURIComponent(state)}`;
        },
      },
      exchangeCode: async ({ code, codeVerifier, redirectUri }) => {
        assert.equal(code, 'pkce_code_123456');
        assert.ok(codeVerifier.length >= 32);
        assert.equal(redirectUri, `https://${TEST_EXT_ID}.chromiumapp.org/google`);
        return {
          ok: true,
          data: { connected: true, scope: GMAIL_SEND_SCOPE, connectedAt: '2026-12-29T00:00:00.000Z' },
        };
      },
      storageArea: sessionArea,
    });
    assert.equal(pkceRes.ok, true);
    assert.equal(pkceRes.connected, true);
    assert.equal(pkceRes.mode, 'server');
    assert.equal('accessToken' in pkceRes, false);
    assert.equal('refreshToken' in pkceRes, false);
    assert.equal(pkceUrl.searchParams.get('response_type'), 'code');
    assert.equal(pkceUrl.searchParams.get('access_type'), 'offline');
    assert.equal(pkceUrl.searchParams.get('prompt'), 'consent');
    assert.equal(pkceUrl.searchParams.get('scope'), GMAIL_SEND_SCOPE);
  });
});
