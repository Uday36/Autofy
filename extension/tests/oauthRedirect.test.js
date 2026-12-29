import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../shared/constants.js';
import { GMAIL_SEND_SCOPE, requestGmailSendToken } from '../src/services/gmailAuth.js';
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
  if (originalChrome === undefined) {
    delete globalThis.chrome;
  } else {
    globalThis.chrome = originalChrome;
  }
});

describe('Google OAuth & Gmail send redirect URI consistency', () => {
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

  it('sends the registered /google redirect URI with least-privilege gmail.send scope for direct Gmail sending', async () => {
    let capturedAuthUrl = null;
    const expectedRedirect = `https://${TEST_EXT_ID}.chromiumapp.org/google`;

    const paths = installChromeIdentityStub(async ({ url, interactive }) => {
      assert.equal(interactive, true);
      capturedAuthUrl = new URL(url);
      const state = capturedAuthUrl.searchParams.get('state');
      return `${expectedRedirect}#access_token=gmail_tok_abc&scope=${encodeURIComponent(GMAIL_SEND_SCOPE)}&expires_in=3600&state=${encodeURIComponent(state)}`;
    });

    const result = await requestGmailSendToken({ clientId: TEST_CLIENT_ID });

    assert.equal(result.ok, true);
    assert.equal(result.accessToken, 'gmail_tok_abc');
    assert.equal(result.expiresIn, 3600);
    assert.deepEqual(paths, ['google']);
    assert.equal(capturedAuthUrl.origin, 'https://accounts.google.com');
    assert.equal(capturedAuthUrl.searchParams.get('client_id'), TEST_CLIENT_ID);
    assert.equal(capturedAuthUrl.searchParams.get('redirect_uri'), expectedRedirect);
    assert.equal(capturedAuthUrl.searchParams.get('response_type'), 'token');
    assert.equal(
      capturedAuthUrl.searchParams.get('scope'),
      'https://www.googleapis.com/auth/gmail.send'
    );

    // Rejects token lacking gmail.send scope (forces reauthorization).
    installChromeIdentityStub(async ({ url }) => {
      const state = new URL(url).searchParams.get('state');
      return `${expectedRedirect}#access_token=gmail_tok_old&scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fgmail.compose&state=${encodeURIComponent(state)}`;
    });
    const missingScope = await requestGmailSendToken({ clientId: TEST_CLIENT_ID });
    assert.equal(missingScope.ok, false);
    assert.equal(missingScope.code, 'MISSING_GMAIL_SEND_SCOPE');

    // Surfaces clear Error 403 / test-user guidance on access_denied.
    installChromeIdentityStub(async () => `${expectedRedirect}#error=access_denied`);
    const denied = await requestGmailSendToken({ clientId: TEST_CLIENT_ID });
    assert.equal(denied.ok, false);
    assert.match(denied.error, /Test users/i);
  });

  it('surfaces the exact non-secret redirect URI when redirect_uri_mismatch occurs', async () => {
    const expectedRedirect = `https://${TEST_EXT_ID}.chromiumapp.org/google`;

    installChromeIdentityStub(async () => `${expectedRedirect}?error=redirect_uri_mismatch`);
    const loginErr = await startGoogleSignIn({ clientId: TEST_CLIENT_ID });
    assert.equal(loginErr.ok, false);
    assert.match(loginErr.error, new RegExp(expectedRedirect.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    installChromeIdentityStub(async () => `${expectedRedirect}#error=redirect_uri_mismatch`);
    const gmailErr = await requestGmailSendToken({ clientId: TEST_CLIENT_ID });
    assert.equal(gmailErr.ok, false);
    assert.match(gmailErr.error, new RegExp(expectedRedirect.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    installChromeIdentityStub(async ({ url }) => {
      const state = new URL(url).searchParams.get('state');
      return `${expectedRedirect}?code=code_123456&state=${encodeURIComponent(state)}`;
    });
    const serverErr = await startGoogleSignIn({
      clientId: TEST_CLIENT_ID,
      exchangeCode: async () => ({
        ok: false,
        code: 'INVALID_REDIRECT_URI',
        error: 'Redirect URI is not allowed.',
      }),
    });
    assert.equal(serverErr.ok, false);
    assert.match(serverErr.error, new RegExp(expectedRedirect.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  });
});
