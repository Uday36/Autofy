import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const VALID_GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

export function assertGoogleConfig(config = env) {
  if (
    !config.googleClientId ||
    !config.googleClientSecret ||
    !Array.isArray(config.googleAllowedRedirectUris) ||
    config.googleAllowedRedirectUris.length === 0
  ) {
    throw new AppError(
      503,
      'Google Sign-In is not configured on the server. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_ALLOWED_REDIRECT_URIS.',
      { code: 'GOOGLE_AUTH_NOT_CONFIGURED' }
    );
  }
}

export async function verifyGoogleAuthorizationCode(
  { code, codeVerifier, redirectUri },
  { config = env, oauthClient } = {}
) {
  assertGoogleConfig(config);

  if (!config.googleAllowedRedirectUris.includes(redirectUri)) {
    if (!config.isProduction) {
      console.warn('[auth][google] Redirect URI rejected against allowlist.', {
        received: redirectUri,
        allowed: config.googleAllowedRedirectUris,
      });
    }
    throw new AppError(400, 'Redirect URI is not allowed.', {
      code: 'INVALID_REDIRECT_URI',
    });
  }

  const client =
    oauthClient ||
    new OAuth2Client(config.googleClientId, config.googleClientSecret, redirectUri);

  let tokens;
  try {
    const tokenResponse = await client.getToken({
      code,
      codeVerifier,
      redirect_uri: redirectUri,
    });
    tokens = tokenResponse?.tokens;
  } catch (error) {
    if (!config.isProduction) {
      const oauthErrorCode = error?.response?.data?.error || error?.code || null;
      console.warn('[auth][google] Token exchange failed.', {
        oauthErrorCode,
      });
    }
    throw new AppError(401, 'Google authorization code exchange failed.', {
      code: 'GOOGLE_CODE_EXCHANGE_FAILED',
    });
  }

  const idToken = tokens?.id_token;
  if (!idToken || typeof idToken !== 'string') {
    throw new AppError(401, 'Google did not return a valid identity token.', {
      code: 'GOOGLE_ID_TOKEN_MISSING',
    });
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: config.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(401, 'Invalid Google identity token.', {
      code: 'GOOGLE_ID_TOKEN_INVALID',
    });
  }

  if (
    !payload ||
    !VALID_GOOGLE_ISSUERS.has(payload.iss) ||
    payload.aud !== config.googleClientId ||
    typeof payload.sub !== 'string' ||
    !payload.sub.trim() ||
    typeof payload.email !== 'string' ||
    !payload.email.trim()
  ) {
    throw new AppError(401, 'Invalid Google identity token claims.', {
      code: 'GOOGLE_ID_TOKEN_CLAIMS_INVALID',
    });
  }

  if (payload.email_verified !== true) {
    throw new AppError(403, 'Your Google email address must be verified to sign in.', {
      code: 'GOOGLE_EMAIL_NOT_VERIFIED',
    });
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === 'number' && payload.exp <= nowSeconds) {
    throw new AppError(401, 'Google identity token has expired.', {
      code: 'GOOGLE_ID_TOKEN_EXPIRED',
    });
  }

  return {
    googleSub: payload.sub.trim(),
    email: payload.email.trim().toLowerCase(),
    emailVerified: true,
  };
}
