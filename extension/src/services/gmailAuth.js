import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../../shared/constants.js';
import { extensionConfig } from '../config/env.js';
import { connectGmailServerAccount } from './api.js';
import {
  clearOAuthFlowLock,
  runManagedWebAuthFlow,
} from './oauthFlowManager.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const TOKEN_EXPIRY_SKEW_MS = 60 * 1000;
const DEFAULT_USER_BUCKET = '__default__';
const FLOW_SETTLE_DELAY_MS = 200;

/**
 * Service-worker memory-only fallback token cache, scoped by Autofy userId.
 * Used only when the persistent server-side Gmail connection endpoint is unavailable.
 * Tokens are NEVER written to chrome.storage, localStorage, MongoDB plaintext, logs, or React state.
 */
const tokenCache = new Map(); // userKey -> { accessToken, expiresAt, scope, grantedAt }
const inFlightRequests = new Map(); // userKey -> Promise<result>

function userBucket(userId) {
  const clean = String(userId || '').trim();
  return clean || DEFAULT_USER_BUCKET;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateState() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

function generateRandomBase64Url(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

async function generatePkceChallenge(codeVerifier) {
  const encoded = new TextEncoder().encode(codeVerifier);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToBase64Url(new Uint8Array(digest));
}

function sanitizeMessage(raw) {
  return String(raw || '')
    .replace(/access_token=[^&\s]+/gi, 'access_token=[REDACTED]')
    .replace(/code=[^&\s]+/gi, 'code=[REDACTED]')
    .replace(/https?:\/\/\S+/gi, '[URL]')
    .trim();
}

function formatGoogleAuthError(errorCode, redirectUri) {
  const code = String(errorCode || '').toLowerCase();
  if (code.includes('only one web auth flow is allowed at a time') || code.includes('already open')) {
    return 'A Google sign-in window is already open. Complete or close it, then try again.';
  }
  if (code.includes('timed out')) {
    return 'Gmail authorization timed out. Please try connecting again.';
  }
  if (code === 'access_denied' || code.includes('did not approve')) {
    return (
      'Gmail authorization was cancelled or blocked. ' +
      'If Google showed Error 403 ("has not completed the Google verification process"), ' +
      'add your Gmail address under OAuth consent screen → Test users in Google Cloud Console (or complete Google app verification).'
    );
  }
  if (code.includes('redirect_uri_mismatch')) {
    return `Gmail OAuth redirect URI mismatch. Register ${redirectUri} in Google Cloud Console.`;
  }
  if (code === 'invalid_scope') {
    return 'Gmail API send scope (gmail.send) is not enabled on the OAuth consent screen in Google Cloud Console.';
  }
  return errorCode
    ? `Gmail authorization failed (${errorCode}).`
    : 'Gmail authorization could not be completed.';
}

function hasValidCachedEntry(entry, nowMs = Date.now()) {
  return Boolean(
    entry &&
      typeof entry.accessToken === 'string' &&
      entry.accessToken.length > 0 &&
      typeof entry.expiresAt === 'number' &&
      entry.expiresAt - TOKEN_EXPIRY_SKEW_MS > nowMs &&
      String(entry.scope || '').split(/\s+/).includes(GMAIL_SEND_SCOPE)
  );
}

/**
 * Returns non-secret in-memory connection status for a given Autofy user.
 * Never exposes any access token.
 */
export function getGmailTokenStatus(userId = '', nowMs = Date.now()) {
  const entry = tokenCache.get(userBucket(userId));
  if (!hasValidCachedEntry(entry, nowMs)) {
    return { connected: false, expiresAt: null, scope: null };
  }
  return {
    connected: true,
    expiresAt: entry.expiresAt,
    scope: entry.scope,
  };
}

/**
 * Removes a single user's cached Gmail token (or all users when omitted).
 */
export function invalidateGmailToken(userId = '') {
  if (userId) {
    tokenCache.delete(userBucket(userId));
    return;
  }
  tokenCache.clear();
}

export function __resetGmailTokenCacheForTests() {
  tokenCache.clear();
  inFlightRequests.clear();
  clearOAuthFlowLock();
}

/**
 * Best-effort disconnect: clears the in-memory token cache immediately and attempts
 * to revoke the cached token with Google without throwing or logging secrets.
 */
export async function disconnectGmailSendToken(userId = '', { fetchImpl = globalThis.fetch } = {}) {
  const key = userBucket(userId);
  const entry = tokenCache.get(key);
  tokenCache.delete(key);
  if (entry?.accessToken && typeof fetchImpl === 'function') {
    try {
      await fetchImpl(GOOGLE_REVOKE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `token=${encodeURIComponent(entry.accessToken)}`,
      });
    } catch {
      // Cache is already cleared locally; network revocation failure is non-fatal.
    }
  }
  return { ok: true, connected: false };
}

function isSilentInteractionError(rawError = '') {
  const lower = String(rawError || '').toLowerCase();
  return (
    lower.includes('interaction_required') ||
    lower.includes('consent_required') ||
    lower.includes('login_required') ||
    lower.includes('account_selection_required') ||
    lower.includes('user interaction required') ||
    lower.includes('authorization page could not be loaded') ||
    lower.includes('did not approve') ||
    lower.includes('window was closed') ||
    lower.includes('no response')
  );
}

/**
 * One-time persistent Gmail connection using Authorization Code + PKCE (`gmail.send` only).
 * Exchanges the code strictly on the backend so NO raw access or refresh token is ever
 * stored in the Chrome extension or exposed to the frontend UI.
 */
export async function connectGmailWithPkce({
  clientId = extensionConfig.googleClientId,
  exchangeCode = connectGmailServerAccount,
  identityApi = typeof chrome !== 'undefined' ? chrome.identity : null,
  storageArea = null,
} = {}) {
  if (!identityApi || typeof identityApi.launchWebAuthFlow !== 'function') {
    return {
      ok: false,
      error: 'Gmail connection requires running Autofy as an unpacked Chrome extension.',
    };
  }
  if (!clientId) {
    return {
      ok: false,
      error: 'Google OAuth Client ID is not configured in extension/.env.',
    };
  }

  const redirectUri = identityApi.getRedirectURL(GOOGLE_OAUTH_REDIRECT_PATH);
  const state = generateState();
  const codeVerifier = generateRandomBase64Url(32);
  const codeChallenge = await generatePkceChallenge(codeVerifier);

  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', GMAIL_SEND_SCOPE);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');
  authUrl.searchParams.set('include_granted_scopes', 'false');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');

  let callbackUrlString;
  try {
    callbackUrlString = await runManagedWebAuthFlow({
      url: authUrl.toString(),
      interactive: true,
      flowKey: 'gmail_connect_pkce',
      identityApi,
      storageArea,
    });
  } catch (error) {
    const safe = sanitizeMessage(error?.message);
    return {
      ok: false,
      code: error?.code || 'GMAIL_AUTH_FAILED',
      error: formatGoogleAuthError(safe, redirectUri),
    };
  }

  if (!callbackUrlString) {
    return { ok: false, error: 'No authorization response received from Google.' };
  }

  let callbackUrl;
  try {
    callbackUrl = new URL(callbackUrlString);
  } catch {
    return { ok: false, error: 'Invalid authorization response from Google.' };
  }

  const oauthError = callbackUrl.searchParams.get('error');
  if (oauthError) {
    return {
      ok: false,
      code: oauthError === 'access_denied' ? 'GMAIL_AUTH_CANCELLED' : 'GMAIL_AUTH_FAILED',
      error: formatGoogleAuthError(oauthError, redirectUri),
    };
  }

  if (callbackUrl.searchParams.get('state') !== state) {
    return { ok: false, error: 'Invalid OAuth state received. Authorization aborted.' };
  }

  const code = callbackUrl.searchParams.get('code');
  if (!code) {
    return { ok: false, error: 'Google did not return an authorization code.' };
  }

  const exchangeRes = await exchangeCode({
    code,
    codeVerifier,
    redirectUri,
  });

  if (!exchangeRes?.ok) {
    return {
      ok: false,
      status: exchangeRes?.status,
      code: exchangeRes?.code || 'GMAIL_CONNECT_FAILED',
      error: exchangeRes?.error || 'Could not save Gmail connection.',
    };
  }

  return {
    ok: true,
    connected: Boolean(exchangeRes.data?.connected ?? true),
    scope: exchangeRes.data?.scope || GMAIL_SEND_SCOPE,
    connectedAt: exchangeRes.data?.connectedAt || new Date().toISOString(),
    mode: 'server',
  };
}

async function runWebAuthFlow({
  clientId,
  interactive,
  promptMode,
  flowKey,
  identityApi = typeof chrome !== 'undefined' ? chrome.identity : null,
  storageArea = null,
}) {
  const redirectUri = identityApi.getRedirectURL(GOOGLE_OAUTH_REDIRECT_PATH);
  const state = generateState();

  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'token');
  authUrl.searchParams.set('scope', GMAIL_SEND_SCOPE);
  authUrl.searchParams.set('state', state);
  if (promptMode) {
    authUrl.searchParams.set('prompt', promptMode);
  }

  let callbackUrlString;
  try {
    callbackUrlString = await runManagedWebAuthFlow({
      url: authUrl.toString(),
      interactive,
      flowKey,
      identityApi,
      storageArea,
    });
  } catch (error) {
    const safe = sanitizeMessage(error?.message);
    return {
      ok: false,
      code: error?.code || '',
      rawError: safe,
      error: formatGoogleAuthError(safe, redirectUri),
    };
  }

  if (!callbackUrlString) {
    return {
      ok: false,
      rawError: 'no response',
      error: 'No authorization response received from Google.',
    };
  }

  let hashParams;
  try {
    const parsed = new URL(callbackUrlString);
    hashParams = new URLSearchParams(parsed.hash ? parsed.hash.slice(1) : parsed.search.slice(1));
  } catch {
    return { ok: false, error: 'Invalid authorization response from Google.' };
  }

  const oauthError = hashParams.get('error');
  if (oauthError) {
    return {
      ok: false,
      rawError: oauthError,
      error: formatGoogleAuthError(oauthError, redirectUri),
    };
  }

  if (hashParams.get('state') !== state) {
    return { ok: false, error: 'Invalid OAuth state received. Authorization aborted.' };
  }

  const accessToken = hashParams.get('access_token');
  if (!accessToken) {
    return { ok: false, error: 'Google did not return a Gmail access token.' };
  }

  const grantedScope = String(hashParams.get('scope') || '').trim();
  if (grantedScope && !grantedScope.split(/\s+/).includes(GMAIL_SEND_SCOPE)) {
    return {
      ok: false,
      code: 'MISSING_GMAIL_SEND_SCOPE',
      error: 'Granted Google permissions do not include Gmail send access (gmail.send). Please reauthorize and grant send permission.',
    };
  }

  const expiresIn = Math.max(60, Number(hashParams.get('expires_in') || 3600));
  return {
    ok: true,
    accessToken,
    scope: grantedScope || GMAIL_SEND_SCOPE,
    expiresIn,
  };
}

/**
 * Fallback least-privilege Gmail OAuth token getter (`gmail.send` only),
 * protected by the centralized `oauthFlowManager` mutex so simultaneous flows
 * cannot collide:
 * 1. Reuses valid in-memory service-worker token (zero popup, zero network call).
 * 2. Coalesces concurrent authorization calls via a single-flight lock.
 * 3. Tries silent non-interactive renewal (`prompt=none`, `interactive: false`) first.
 * 4. Waits briefly for Chrome to finish closing the silent flow before opening
 *    interactive auth ONLY when genuinely needed.
 */
export async function requestGmailSendToken({
  userId = '',
  clientId = extensionConfig.googleClientId,
  forceConsent = false,
  allowInteractive = true,
  skipCache = false,
  now = () => Date.now(),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  storageArea = null,
} = {}) {
  if (
    typeof chrome === 'undefined' ||
    !chrome.identity ||
    typeof chrome.identity.launchWebAuthFlow !== 'function'
  ) {
    return {
      ok: false,
      error: 'Gmail sending requires running Autofy as an unpacked Chrome extension.',
    };
  }

  if (!clientId) {
    return {
      ok: false,
      error: 'Google OAuth Client ID is not configured in extension/.env.',
    };
  }

  const key = userBucket(userId);
  const currentTime = now();

  if (!skipCache && !forceConsent) {
    const cached = tokenCache.get(key);
    if (hasValidCachedEntry(cached, currentTime)) {
      return {
        ok: true,
        accessToken: cached.accessToken,
        scope: cached.scope,
        expiresIn: Math.max(1, Math.round((cached.expiresAt - currentTime) / 1000)),
        expiresAt: cached.expiresAt,
        reused: true,
        source: 'cache',
      };
    }
  }

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const flowPromise = (async () => {
    let result = null;
    let needsConsentPrompt = forceConsent;
    let ranSilent = false;

    if (!forceConsent) {
      ranSilent = true;
      const silentRes = await runWebAuthFlow({
        clientId,
        interactive: false,
        promptMode: 'none',
        flowKey: `gmail_silent_${key}`,
        storageArea,
      });
      if (silentRes.ok) {
        result = { ...silentRes, reused: true, source: 'silent' };
      } else if (silentRes.code === 'OAUTH_FLOW_IN_PROGRESS') {
        return {
          ok: false,
          code: 'OAUTH_FLOW_IN_PROGRESS',
          error: silentRes.error,
        };
      } else if (silentRes.code === 'MISSING_GMAIL_SEND_SCOPE') {
        if (!allowInteractive) {
          return {
            ok: false,
            code: 'MISSING_GMAIL_SEND_SCOPE',
            needsReauth: true,
            error: silentRes.error,
          };
        }
        needsConsentPrompt = true;
        result = null;
      } else if (!allowInteractive) {
        return {
          ok: false,
          code: silentRes.code || 'GMAIL_INTERACTION_REQUIRED',
          needsReauth: true,
          error: silentRes.error,
        };
      } else if (!isSilentInteractionError(silentRes.rawError)) {
        return {
          ok: false,
          code: silentRes.code || 'GMAIL_AUTH_FAILED',
          error: silentRes.error,
        };
      }
    }

    if (!result) {
      if (!allowInteractive) {
        return {
          ok: false,
          code: 'GMAIL_INTERACTION_REQUIRED',
          needsReauth: true,
          error: 'Gmail authorization is required to send emails.',
        };
      }

      // Let Chrome's internal identity window fully close after a silent probe
      // before opening the interactive flow (prevents "Only one web auth flow").
      if (ranSilent && FLOW_SETTLE_DELAY_MS > 0) {
        await sleep(FLOW_SETTLE_DELAY_MS);
      }

      const interactiveRes = await runWebAuthFlow({
        clientId,
        interactive: true,
        promptMode: needsConsentPrompt ? 'consent' : null,
        flowKey: `gmail_interactive_${key}`,
        storageArea,
      });

      if (!interactiveRes.ok) {
        return {
          ok: false,
          code: interactiveRes.code || 'GMAIL_AUTH_FAILED',
          error: interactiveRes.error,
        };
      }

      result = { ...interactiveRes, reused: false, source: 'interactive' };
    }

    const grantedAt = now();
    const expiresAt = grantedAt + result.expiresIn * 1000;
    tokenCache.set(key, {
      accessToken: result.accessToken,
      expiresAt,
      scope: result.scope,
      grantedAt,
    });

    return {
      ok: true,
      accessToken: result.accessToken,
      scope: result.scope,
      expiresIn: result.expiresIn,
      expiresAt,
      reused: result.reused,
      source: result.source,
    };
  })();

  inFlightRequests.set(key, flowPromise);
  try {
    return await flowPromise;
  } finally {
    inFlightRequests.delete(key);
  }
}
