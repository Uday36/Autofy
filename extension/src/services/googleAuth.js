import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../../shared/constants.js';
import { extensionConfig } from '../config/env.js';
import { exchangeGoogleAuthCode } from './api.js';
import { runManagedWebAuthFlow } from './oauthFlowManager.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_SCOPES = 'openid email profile';

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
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

function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }

  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function sanitizeDiagnosticMessage(rawMessage) {
  return String(rawMessage || '')
    .replace(/https?:\/\/\S+/gi, '[URL]')
    .replace(/code=[^&\s]+/gi, 'code=[REDACTED]')
    .replace(/state=[^&\s]+/gi, 'state=[REDACTED]')
    .trim();
}

/**
 * Runs Google OAuth 2.0 Authorization Code flow with PKCE (S256) and state validation
 * via chrome.identity.launchWebAuthFlow. Designed to run in the background service worker
 * so closing the extension popup during sign-in does not interrupt the flow.
 */
export async function startGoogleSignIn({
  clientId = extensionConfig.googleClientId,
  exchangeCode = exchangeGoogleAuthCode,
} = {}) {
  if (
    typeof chrome === 'undefined' ||
    !chrome.identity ||
    typeof chrome.identity.launchWebAuthFlow !== 'function'
  ) {
    return {
      ok: false,
      error: 'Google Sign-In requires running Autofy as an unpacked Chrome extension.',
    };
  }

  if (!clientId) {
    return {
      ok: false,
      error: 'Google Sign-In is not configured. Set VITE_GOOGLE_CLIENT_ID in extension/.env and rebuild.',
    };
  }

  const redirectUri = chrome.identity.getRedirectURL(GOOGLE_OAUTH_REDIRECT_PATH);
  const state = generateRandomBase64Url(32);
  const codeVerifier = generateRandomBase64Url(32);
  const codeChallenge = await generatePkceChallenge(codeVerifier);

  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', GOOGLE_SCOPES);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('prompt', 'select_account');

  let callbackUrlString;
  try {
    callbackUrlString = await runManagedWebAuthFlow({
      url: authUrl.toString(),
      interactive: true,
      flowKey: 'google_sign_in',
    });
  } catch (error) {
    const safeMessage = sanitizeDiagnosticMessage(error?.message);
    const cancelled = safeMessage.toLowerCase().includes('did not approve');
    const isRedirectMismatch = safeMessage.toLowerCase().includes('redirect_uri_mismatch');
    const isBusy = error?.code === 'OAUTH_FLOW_IN_PROGRESS';
    return {
      ok: false,
      code: error?.code,
      error: isBusy
        ? safeMessage
        : cancelled
          ? 'Google sign-in was cancelled.'
          : isRedirectMismatch
            ? `Google OAuth redirect URI mismatch. Register ${redirectUri} in Google Cloud Console.`
            : safeMessage
              ? `Google sign-in could not be completed: ${safeMessage}`
              : 'Google sign-in could not be completed.',
    };
  }

  if (!callbackUrlString) {
    return {
      ok: false,
      error: 'Google sign-in did not return an authorization response.',
    };
  }

  let callbackUrl;
  try {
    callbackUrl = new URL(callbackUrlString);
  } catch {
    return {
      ok: false,
      error: 'Invalid Google sign-in redirect response.',
    };
  }

  const oauthError = callbackUrl.searchParams.get('error');
  if (oauthError) {
    return {
      ok: false,
      error:
        oauthError === 'access_denied'
          ? 'Google sign-in was cancelled.'
          : oauthError === 'redirect_uri_mismatch'
            ? `Google OAuth redirect URI mismatch. Register ${redirectUri} in Google Cloud Console.`
            : `Google sign-in failed (${oauthError}). Please try again.`,
    };
  }

  const returnedState = callbackUrl.searchParams.get('state');
  const code = callbackUrl.searchParams.get('code');

  if (!returnedState || !timingSafeStringEqual(state, returnedState)) {
    return {
      ok: false,
      error: 'Invalid OAuth state received. Sign-in aborted for security.',
    };
  }

  if (!code) {
    return {
      ok: false,
      error: 'Google sign-in did not return an authorization code.',
    };
  }

  const backendResult = await exchangeCode({
    code,
    codeVerifier,
    redirectUri,
  });

  if (!backendResult.ok) {
    const errorMessage =
      backendResult.code === 'INVALID_REDIRECT_URI'
        ? `Google OAuth redirect URI (${redirectUri}) is not in the server allowlist.`
        : backendResult.error || 'Failed to verify Google sign-in with the server.';
    return {
      ok: false,
      error: errorMessage,
      code: backendResult.code,
    };
  }

  return {
    ok: true,
    user: backendResult.data.user,
  };
}
