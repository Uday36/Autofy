import { GOOGLE_OAUTH_REDIRECT_PATH } from '../../../shared/constants.js';
import { extensionConfig } from '../config/env.js';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose';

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

/**
 * Requests a least-privilege, short-lived Gmail OAuth token (`gmail.compose` only)
 * via chrome.identity.launchWebAuthFlow so Autofy can create drafts (never read inbox
 * or auto-send emails). Token is returned in memory only and never persisted.
 */
export async function requestGmailComposeToken({
  clientId = extensionConfig.googleClientId,
} = {}) {
  if (
    typeof chrome === 'undefined' ||
    !chrome.identity ||
    typeof chrome.identity.launchWebAuthFlow !== 'function'
  ) {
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

  const redirectUri = chrome.identity.getRedirectURL(GOOGLE_OAUTH_REDIRECT_PATH);
  const state = generateState();

  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'token');
  authUrl.searchParams.set('scope', GMAIL_COMPOSE_SCOPE);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'consent');

  let callbackUrlString;
  try {
    callbackUrlString = await chrome.identity.launchWebAuthFlow({
      url: authUrl.toString(),
      interactive: true,
    });
  } catch (error) {
    const safe = sanitizeMessage(error?.message);
    const cancelled = safe.toLowerCase().includes('did not approve');
    const isRedirectMismatch = safe.toLowerCase().includes('redirect_uri_mismatch');
    return {
      ok: false,
      error: cancelled
        ? 'Gmail authorization was cancelled.'
        : isRedirectMismatch
          ? `Gmail OAuth redirect URI mismatch. Register ${redirectUri} in Google Cloud Console.`
          : safe
            ? `Gmail authorization failed: ${safe}`
            : 'Gmail authorization could not be completed.',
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
      error:
        oauthError === 'access_denied'
          ? 'Gmail authorization was cancelled.'
          : oauthError === 'redirect_uri_mismatch'
            ? `Gmail OAuth redirect URI mismatch. Register ${redirectUri} in Google Cloud Console.`
            : `Gmail authorization failed (${oauthError}).`,
    };
  }

  if (hashParams.get('state') !== state) {
    return { ok: false, error: 'Invalid OAuth state received. Authorization aborted.' };
  }

  const accessToken = hashParams.get('access_token');
  if (!accessToken) {
    return { ok: false, error: 'Google did not return a Gmail access token.' };
  }

  return {
    ok: true,
    accessToken,
    expiresIn: Number(hashParams.get('expires_in') || 3600),
  };
}
