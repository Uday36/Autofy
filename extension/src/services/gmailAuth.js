import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../../shared/constants.js';
import { extensionConfig } from '../config/env.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const TOKEN_EXPIRY_SKEW_MS = 60 * 1000;
const DEFAULT_USER_BUCKET = '__default__';

/**
 * Service-worker memory-only Gmail OAuth token cache, scoped by Autofy userId.
 * Tokens are NEVER written to chrome.storage, localStorage, MongoDB, logs, or React state.
 */
const tokenCache = new Map(); // userKey -> { accessToken, expiresAt, scope, grantedAt }
const inFlightRequests = new Map(); // userKey -> Promise<result>

function userBucket(userId) {
  const clean = String(userId || '').trim();
  return clean || DEFAULT_USER_BUCKET;
}

function generateState() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sanitizeMessage(raw) {
  return String(raw || '')
    .replace(/access_token=[^&\s]+/gi, 'access_token=[REDACTED]')
    .replace(/https?:\/\/\S+/gi, '[URL]')
    .trim();
}

function formatGoogleAuthError(errorCode, redirectUri) {
  const code = String(errorCode || '').toLowerCase();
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
 * Returns non-secret connection status for a given Autofy user.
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

async function runWebAuthFlow({ clientId, interactive, promptMode }) {
  const redirectUri = chrome.identity.getRedirectURL(GOOGLE_OAUTH_REDIRECT_PATH);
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
    callbackUrlString = await chrome.identity.launchWebAuthFlow({
      url: authUrl.toString(),
      interactive,
    });
  } catch (error) {
    const safe = sanitizeMessage(error?.message);
    return {
      ok: false,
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
 * Obtains a least-privilege Gmail OAuth token (`gmail.send` only) while preventing
 * repeated interactive sign-in prompts:
 * 1. Reuses a valid in-memory service-worker token (no popup, no network call).
 * 2. Deduplicates concurrent authorization requests via a single-flight lock.
 * 3. Tries silent non-interactive renewal (`interactive: false`, `prompt=none`) first.
 * 4. Launches interactive authorization ONLY when genuinely needed (never connected,
 *    revoked, missing scope, or expired Google session).
 *
 * Raw tokens remain strictly in service-worker memory and are never persisted to storage.
 */
export async function requestGmailSendToken({
  userId = '',
  clientId = extensionConfig.googleClientId,
  forceConsent = false,
  allowInteractive = true,
  skipCache = false,
  now = () => Date.now(),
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

  // Prevent multiple simultaneous OAuth windows for the same user.
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const flowPromise = (async () => {
    let result = null;
    let needsConsentPrompt = forceConsent;

    // Try silent non-interactive renewal first unless explicit re-consent was requested.
    if (!forceConsent) {
      const silentRes = await runWebAuthFlow({
        clientId,
        interactive: false,
        promptMode: 'none',
      });
      if (silentRes.ok) {
        result = { ...silentRes, reused: true, source: 'silent' };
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
        // Non-interaction configuration errors (e.g. redirect_uri_mismatch, invalid_scope)
        // should fail fast without opening a redundant interactive window.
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

      const interactiveRes = await runWebAuthFlow({
        clientId,
        interactive: true,
        promptMode: needsConsentPrompt ? 'consent' : null,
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
