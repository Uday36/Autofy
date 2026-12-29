import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import {
  GmailConnection,
  toPublicGmailConnectionStatus,
} from '../models/GmailConnection.js';
import { AppError } from '../utils/appError.js';
import { assertGoogleConfig } from './googleAuthService.js';

export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
const TOKEN_EXPIRY_SKEW_MS = 60 * 1000;

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function deriveEncryptionKey(config = env) {
  const secret = config.gmailTokenEncryptionKey || config.accessTokenSecret || '';
  if (!secret || secret.length < 16) {
    throw new AppError(
      503,
      'Server encryption secret is not configured for Gmail connections.',
      { code: 'GMAIL_ENCRYPTION_NOT_CONFIGURED' }
    );
  }
  return crypto.createHash('sha256').update(`autofy:gmail-token:v1:${secret}`).digest();
}

export function encryptGmailSecret(plaintext, config = env) {
  const key = deriveEncryptionKey(config);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plaintext), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptGmailSecret(payload, config = env) {
  if (!payload || typeof payload !== 'string') return '';
  const parts = payload.split('.');
  if (parts.length !== 3) return '';
  try {
    const key = deriveEncryptionKey(config);
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const data = Buffer.from(parts[2], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

/**
 * Exchanges a one-time PKCE authorization code for a Gmail `gmail.send` refresh token,
 * encrypts tokens with AES-256-GCM, and saves them per authenticated user.
 * Raw tokens are NEVER returned to the extension, UI, or logs.
 */
export async function connectGmailAccount(
  { userId, code, codeVerifier, redirectUri },
  {
    config = env,
    ConnectionModel = GmailConnection,
    oauthClient = null,
  } = {}
) {
  assertDatabaseConnected();
  assertGoogleConfig(config);

  if (!config.googleAllowedRedirectUris.includes(redirectUri)) {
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
  } catch {
    throw new AppError(401, 'Gmail authorization code exchange failed. Please reconnect Gmail.', {
      code: 'GMAIL_CODE_EXCHANGE_FAILED',
    });
  }

  const grantedScope = String(tokens?.scope || '').trim();
  if (grantedScope && !grantedScope.split(/\s+/).includes(GMAIL_SEND_SCOPE)) {
    throw new AppError(
      403,
      'Granted Google permissions do not include Gmail send access (gmail.send).',
      { code: 'MISSING_GMAIL_SEND_SCOPE' }
    );
  }

  const existing = await ConnectionModel.findOne({ userId })
    .select('+encryptedRefreshToken')
    .lean();

  let refreshTokenToStore = tokens?.refresh_token || '';
  if (!refreshTokenToStore && existing?.encryptedRefreshToken) {
    refreshTokenToStore = decryptGmailSecret(existing.encryptedRefreshToken, config);
  }
  if (!refreshTokenToStore) {
    throw new AppError(
      400,
      'Google did not return a reusable Gmail authorization token. Please remove Autofy access in your Google Account permissions and connect Gmail once again.',
      { code: 'GMAIL_REFRESH_TOKEN_MISSING' }
    );
  }

  const accessToken = tokens?.access_token || '';
  const accessTokenExpiresAt = tokens?.expiry_date
    ? new Date(tokens.expiry_date)
    : accessToken
      ? new Date(Date.now() + 3500 * 1000)
      : null;

  const updated = await ConnectionModel.findOneAndUpdate(
    { userId },
    {
      $set: {
        scope: GMAIL_SEND_SCOPE,
        encryptedRefreshToken: encryptGmailSecret(refreshTokenToStore, config),
        encryptedAccessToken: accessToken ? encryptGmailSecret(accessToken, config) : null,
        accessTokenExpiresAt,
        connectedAt: new Date(),
        revokedAt: null,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  return toPublicGmailConnectionStatus(updated);
}

export async function getGmailConnectionStatus(
  { userId },
  { ConnectionModel = GmailConnection } = {}
) {
  assertDatabaseConnected();
  const doc = await ConnectionModel.findOne({ userId }).lean();
  return toPublicGmailConnectionStatus(doc);
}

/**
 * Returns a valid short-lived Gmail access token strictly inside server memory,
 * transparently refreshing via the encrypted refresh token whenever expired.
 */
export async function getValidServerGmailAccessToken(
  { userId, forceRefresh = false },
  {
    config = env,
    ConnectionModel = GmailConnection,
    oauthClient = null,
    now = () => Date.now(),
  } = {}
) {
  assertDatabaseConnected();
  assertGoogleConfig(config);

  const doc = await ConnectionModel.findOne({ userId })
    .select('+encryptedRefreshToken +encryptedAccessToken')
    .lean();

  if (!doc || doc.revokedAt || !doc.encryptedRefreshToken) {
    throw new AppError(403, 'Gmail is not connected. Connect your Gmail account once to send emails.', {
      code: 'GMAIL_NOT_CONNECTED',
    });
  }

  const nowMs = now();
  const expiresMs = doc.accessTokenExpiresAt ? new Date(doc.accessTokenExpiresAt).getTime() : 0;

  if (!forceRefresh && doc.encryptedAccessToken && expiresMs - TOKEN_EXPIRY_SKEW_MS > nowMs) {
    const cachedAccess = decryptGmailSecret(doc.encryptedAccessToken, config);
    if (cachedAccess) {
      return cachedAccess;
    }
  }

  const refreshToken = decryptGmailSecret(doc.encryptedRefreshToken, config);
  if (!refreshToken) {
    await ConnectionModel.updateOne(
      { userId },
      { $set: { revokedAt: new Date(), encryptedAccessToken: null } }
    );
    throw new AppError(
      403,
      'Saved Gmail connection could not be read. Please reconnect Gmail once.',
      { code: 'GMAIL_RECONNECT_REQUIRED' }
    );
  }

  const client =
    oauthClient ||
    new OAuth2Client(config.googleClientId, config.googleClientSecret);
  client.setCredentials({ refresh_token: refreshToken });

  let refreshed;
  try {
    const response = await client.refreshAccessToken();
    refreshed = response?.credentials || response?.res?.data || null;
  } catch (error) {
    const errCode = String(error?.response?.data?.error || error?.message || '').toLowerCase();
    if (errCode.includes('invalid_grant') || errCode.includes('revoked') || errCode.includes('expired')) {
      await ConnectionModel.updateOne(
        { userId },
        {
          $set: {
            revokedAt: new Date(),
            encryptedAccessToken: null,
            accessTokenExpiresAt: null,
          },
        }
      );
      throw new AppError(
        403,
        'Your Gmail authorization expired or was revoked. Please reconnect Gmail once.',
        { code: 'GMAIL_RECONNECT_REQUIRED' }
      );
    }
    throw new AppError(
      502,
      'Could not renew Gmail authorization right now. Please try again shortly.',
      { code: 'GMAIL_REFRESH_FAILED' }
    );
  }

  const nextAccessToken = refreshed?.access_token || '';
  if (!nextAccessToken) {
    throw new AppError(
      403,
      'Google did not return a valid Gmail access token. Please reconnect Gmail once.',
      { code: 'GMAIL_RECONNECT_REQUIRED' }
    );
  }

  const nextExpiry = refreshed?.expiry_date
    ? new Date(refreshed.expiry_date)
    : new Date(nowMs + Math.max(60, Number(refreshed?.expires_in || 3600)) * 1000);

  await ConnectionModel.updateOne(
    { userId },
    {
      $set: {
        encryptedAccessToken: encryptGmailSecret(nextAccessToken, config),
        accessTokenExpiresAt: nextExpiry,
        lastUsedAt: new Date(nowMs),
        revokedAt: null,
      },
    }
  );

  return nextAccessToken;
}

export async function disconnectGmailAccount(
  { userId },
  {
    config = env,
    ConnectionModel = GmailConnection,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  assertDatabaseConnected();
  const doc = await ConnectionModel.findOneAndDelete({ userId })
    .select('+encryptedRefreshToken')
    .lean();

  if (doc?.encryptedRefreshToken && typeof fetchImpl === 'function') {
    const refreshToken = decryptGmailSecret(doc.encryptedRefreshToken, config);
    if (refreshToken) {
      try {
        await fetchImpl(GOOGLE_REVOKE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `token=${encodeURIComponent(refreshToken)}`,
        });
      } catch {
        // Record is already deleted locally; network revoke failure is non-fatal.
      }
    }
  }

  return { connected: false, scope: null, connectedAt: null, needsReconnect: false };
}
