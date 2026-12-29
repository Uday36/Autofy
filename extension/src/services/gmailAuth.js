import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../../shared/constants.js';
import { extensionConfig } from '../config/env.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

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

/**
 * Requests a least-privilege, short-lived Gmail OAuth token (`gmail.send` only)
 * via chrome.identity.launchWebAuthFlow so Autofy can send the user's reviewed email
 * directly without requesting inbox-read or draft-management access.
 *
 * Token is returned in memory only and never persisted to storage.
 */
export async function requestGmailSendToken({
  clientId = extensionConfig.googleClientId,
  forceConsent = true,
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

  const redirectUri = chrome.identity.getRedirectURL(GOOGLE_OAUTH_REDIRECT_PATH);
  const state = generateState();

  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'token');
  authUrl.searchParams.set('scope', GMAIL_SEND_SCOPE);
  authUrl.searchParams.set('state', state);
  if (forceConsent) {
    authUrl.searchParams.set('prompt', 'consent');
  }

  let callbackUrlString;
  try {
    callbackUrlString = await chrome.identity.launchWebAuthFlow({
      url: authUrl.toString(),
      interactive: true,
    });
  } catch (error) {
    const safe = sanitizeMessage(error?.message);
    return {
      ok: false,
      error: formatGoogleAuthError(safe, redirectUri),
    };
  }

  if (!callbackUrlString) {
    return { ok: false, error: 'No authorization response received from Google.' };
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

  // Verify the granted scopes include `gmail.send` when Google returns the `scope` parameter.
  const grantedScope = String(hashParams.get('scope') || '').trim();
  if (grantedScope && !grantedScope.split(/\s+/).includes(GMAIL_SEND_SCOPE)) {
    return {
      ok: false,
      code: 'MISSING_GMAIL_SEND_SCOPE',
      error: 'Granted Google permissions do not include Gmail send access (gmail.send). Please reauthorize and grant send permission.',
    };
  }

  return {
    ok: true,
    accessToken,
    scope: grantedScope || GMAIL_SEND_SCOPE,
    expiresIn: Number(hashParams.get('expires_in') || 3600),
  };
}
