import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDurationToSeconds } from '../utils/duration.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(currentDir, '../../.env');

dotenv.config({ path: serverEnvPath });

const ALLOWED_NODE_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_ORIGIN_PROTOCOLS = new Set(['http:', 'https:', 'chrome-extension:']);
const MIN_SECRET_LENGTH = 32;

function parsePort(rawPort) {
  if (rawPort === undefined || rawPort.trim() === '') {
    return 5000;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('Invalid PORT environment variable. Must be an integer between 1 and 65535.');
  }

  return parsed;
}

function parseNodeEnv(rawEnv) {
  const value = (rawEnv || 'development').trim().toLowerCase();
  if (!ALLOWED_NODE_ENVS.has(value)) {
    throw new Error(
      `Invalid NODE_ENV "${value}". Expected one of: ${Array.from(ALLOWED_NODE_ENVS).join(', ')}.`
    );
  }
  return value;
}

export function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    return false;
  }
  const value = String(rawValue).trim().toLowerCase();
  if (!value || value === 'false' || value === '0') {
    return false;
  }
  if (value === 'true') {
    throw new Error(
      'Invalid TRUST_PROXY value "true". Specify an exact integer hop count (0-10, e.g., 1 behind a single reverse proxy) to prevent X-Forwarded-For spoofing.'
    );
  }
  const hops = Number(value);
  if (!Number.isInteger(hops) || hops < 0 || hops > 10) {
    throw new Error('Invalid TRUST_PROXY environment variable. Must be "false" or an integer between 0 and 10.');
  }
  return hops === 0 ? false : hops;
}

/**
 * Checks production configuration readiness without exposing secret values.
 * Returns { fatalErrors, warnings } so server startup can fail fast on unsafe origins
 * and warn honestly on optional/unconfigured integrations.
 */
export function evaluateProductionReadiness(config) {
  const fatalErrors = [];
  const warnings = [];

  if (config.nodeEnv !== 'production') {
    return { fatalErrors, warnings };
  }

  if (!config.isMongoConfigured) {
    fatalErrors.push('MONGODB_URI is required in production.');
  }
  if (!config.isTokenAuthConfigured) {
    fatalErrors.push('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET are required in production.');
  }
  if (config.resumeStorageProvider === 'local') {
    fatalErrors.push(
      'RESUME_STORAGE_PROVIDER must not be "local" in production (ephemeral local disk is unsafe for user resumes). Use "gridfs" (card-free on MongoDB Atlas) or "r2".'
    );
  } else if (config.resumeStorageProvider === 'r2' && !config.isR2Configured) {
    fatalErrors.push(
      'Cloudflare R2 credentials are required when RESUME_STORAGE_PROVIDER="r2" (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).'
    );
  } else if (config.resumeStorageProvider === 'gridfs' && !config.isMongoConfigured) {
    fatalErrors.push(
      'MONGODB_URI is required when RESUME_STORAGE_PROVIDER="gridfs".'
    );
  }

  const hasLocalOrigin = (config.clientOrigins || []).some((origin) => {
    try {
      const host = new URL(origin).hostname.toLowerCase();
      return host === 'localhost' || host === '127.0.0.1';
    } catch {
      return false;
    }
  });
  if (hasLocalOrigin) {
    fatalErrors.push('CLIENT_ORIGIN must not include localhost or 127.0.0.1 in production.');
  }

  if (!config.isGoogleAuthConfigured) {
    warnings.push('Google OAuth is not fully configured (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_ALLOWED_REDIRECT_URIS).');
  }
  if (!config.isEmailOtpConfigured) {
    warnings.push('Resend Email OTP is not fully configured (RESEND_API_KEY, EMAIL_FROM).');
  } else if (/your-verified-domain|resend\.dev/i.test(config.emailFrom || '')) {
    warnings.push('EMAIL_FROM appears to use a placeholder or sandbox domain; verify a custom sender domain before launch.');
  }
  if (!config.isAiAnalysisConfigured) {
    warnings.push('GEMINI_API_KEY is not configured; AI features will return HTTP 503.');
  }
  if (!config.trustProxy) {
    warnings.push('TRUST_PROXY is disabled. Set TRUST_PROXY=1 behind a single reverse proxy so IP rate limits isolate users properly.');
  }

  return { fatalErrors, warnings };
}

function parsePositiveInt(rawValue, fallback, label, min, max) {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`Invalid ${label}. Must be an integer between ${min} and ${max}.`);
  }
  return parsed;
}

function parseClientOrigins(rawOrigins) {
  const fallback = ['http://localhost:5173'];
  if (!rawOrigins || rawOrigins.trim() === '') {
    return fallback;
  }

  const origins = rawOrigins
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    return fallback;
  }

  for (const origin of origins) {
    if (origin === '*') {
      throw new Error('CLIENT_ORIGIN cannot use wildcard "*". Specify explicit allowed origins.');
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(origin);
    } catch {
      throw new Error(`Invalid origin in CLIENT_ORIGIN: "${origin}". Must be a valid origin URL.`);
    }

    if (!ALLOWED_ORIGIN_PROTOCOLS.has(parsedUrl.protocol)) {
      throw new Error(
        `Unsupported protocol in CLIENT_ORIGIN entry "${origin}". Allowed: http:, https:, chrome-extension:.`
      );
    }
  }

  return origins.map((origin) => origin.replace(/\/+$/, '').toLowerCase());
}

function parseMongoUri(rawUri, nodeEnv) {
  const value = (rawUri || '').trim();

  if (!value) {
    if (nodeEnv === 'production') {
      throw new Error('MONGODB_URI is required when NODE_ENV is set to "production".');
    }
    return '';
  }

  const hasValidPrefix = value.startsWith('mongodb://') || value.startsWith('mongodb+srv://');
  if (!hasValidPrefix) {
    throw new Error(
      'Invalid MONGODB_URI format. Connection string must start with "mongodb://" or "mongodb+srv://".'
    );
  }

  return value;
}

function parseSecret(rawSecret, name, nodeEnv) {
  const value = (rawSecret || '').trim();
  if (!value) {
    if (nodeEnv === 'production') {
      throw new Error(`${name} is required when NODE_ENV is set to "production".`);
    }
    return '';
  }

  if (value.length < MIN_SECRET_LENGTH) {
    throw new Error(`${name} must be at least ${MIN_SECRET_LENGTH} characters long.`);
  }

  return value;
}

function parseRedirectUris(rawUris, nodeEnv) {
  const value = (rawUris || '').trim();
  if (!value) {
    return [];
  }

  const uris = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  for (const uri of uris) {
    let parsed;
    try {
      parsed = new URL(uri);
    } catch {
      throw new Error(`Invalid URL in GOOGLE_ALLOWED_REDIRECT_URIS: "${uri}".`);
    }

    const isLocalHttp =
      nodeEnv !== 'production' &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

    if (parsed.protocol !== 'https:' && !isLocalHttp) {
      throw new Error(
        `GOOGLE_ALLOWED_REDIRECT_URIS entries must use https: (got "${parsed.protocol}").`
      );
    }
  }

  return uris;
}

function parseEmailFrom(rawFrom) {
  const value = (rawFrom || '').trim();
  if (!value) {
    return '';
  }

  // Accepts "email@domain.com" or "Display Name <email@domain.com>"
  const angleMatch = /<([^<>]+)>$/.exec(value);
  const emailPart = angleMatch ? angleMatch[1].trim() : value;
  const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPart);

  if (!isValid) {
    throw new Error('Invalid EMAIL_FROM format. Use "sender@domain.com" or "Name <sender@domain.com>".');
  }

  return value;
}

const nodeEnv = parseNodeEnv(process.env.NODE_ENV);
const port = parsePort(process.env.PORT);
const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
const clientOrigins = parseClientOrigins(process.env.CLIENT_ORIGIN);
const mongoUri = parseMongoUri(process.env.MONGODB_URI, nodeEnv);

const accessTokenSecret = parseSecret(process.env.ACCESS_TOKEN_SECRET, 'ACCESS_TOKEN_SECRET', nodeEnv);
const refreshTokenSecret = parseSecret(process.env.REFRESH_TOKEN_SECRET, 'REFRESH_TOKEN_SECRET', nodeEnv);

if (accessTokenSecret && refreshTokenSecret && accessTokenSecret === refreshTokenSecret) {
  throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be different values.');
}

const accessTokenExpiry = (process.env.ACCESS_TOKEN_EXPIRY || '15m').trim();
const refreshTokenExpiry = (process.env.REFRESH_TOKEN_EXPIRY || '30d').trim();

const accessTokenTtlSeconds = parseDurationToSeconds(accessTokenExpiry, 'ACCESS_TOKEN_EXPIRY');
const refreshTokenTtlSeconds = parseDurationToSeconds(refreshTokenExpiry, 'REFRESH_TOKEN_EXPIRY');

if (accessTokenTtlSeconds > 60 * 60 * 24) {
  throw new Error('ACCESS_TOKEN_EXPIRY should be short-lived (at most 24h).');
}

const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
const googleAllowedRedirectUris = parseRedirectUris(
  process.env.GOOGLE_ALLOWED_REDIRECT_URIS,
  nodeEnv
);

const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
const emailFrom = parseEmailFrom(process.env.EMAIL_FROM);

export function parsePositiveIntWithFallback(rawValue, defaultValue, min = 1, max = Number.MAX_SAFE_INTEGER) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return defaultValue;
  }
  const parsed = Number(String(rawValue).trim());
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return defaultValue;
  }
  return parsed;
}

const otpExpiryMinutes = parsePositiveIntWithFallback(
  process.env.OTP_EXPIRY_MINUTES,
  10,
  1,
  60
);
const otpResendCooldownSeconds = parsePositiveIntWithFallback(
  process.env.OTP_RESEND_COOLDOWN_SECONDS,
  60,
  5,
  600
);
const otpMaxAttempts = parsePositiveIntWithFallback(
  process.env.OTP_MAX_ATTEMPTS,
  5,
  3,
  20
);
const otpMaxPerHour = parsePositiveIntWithFallback(
  process.env.OTP_MAX_PER_HOUR,
  5,
  1,
  50
);
const otpRateLimitWindowMs = parsePositiveIntWithFallback(
  process.env.OTP_RATE_LIMIT_WINDOW_MS,
  15 * 60 * 1000,
  60 * 1000,
  24 * 60 * 60 * 1000
);
const otpMaxPerEmailWindow = parsePositiveIntWithFallback(
  process.env.OTP_MAX_PER_EMAIL_WINDOW,
  5,
  1,
  50
);
const otpIpMaxPerWindow = parsePositiveIntWithFallback(
  process.env.OTP_IP_MAX_PER_WINDOW,
  10,
  1,
  200
);
const otpVerifyIpMaxPerWindow = parsePositiveIntWithFallback(
  process.env.OTP_VERIFY_IP_MAX_PER_WINDOW,
  15,
  1,
  200
);
const otpHourlyRetryAfterSeconds = parsePositiveIntWithFallback(
  process.env.OTP_HOURLY_RETRY_AFTER_SECONDS,
  15 * 60,
  60,
  3600
);

const ALLOWED_STORAGE_PROVIDERS = new Set(['local', 'gridfs', 'r2']);

export function parseStorageProvider(
  rawProvider,
  { nodeEnv, isR2Configured = false, isMongoConfigured = false } = {}
) {
  const value = String(rawProvider ?? '').trim().toLowerCase();
  if (!value) {
    if (nodeEnv === 'production') {
      return isR2Configured ? 'r2' : 'gridfs';
    }
    // Use shared GridFS in development when MongoDB is configured so resumes uploaded
    // locally stay readable by Render (and vice versa). Keep tests/offline dev on local.
    if (nodeEnv === 'development' && isMongoConfigured) {
      return isR2Configured ? 'r2' : 'gridfs';
    }
    return isR2Configured ? 'r2' : 'local';
  }
  if (!ALLOWED_STORAGE_PROVIDERS.has(value)) {
    throw new Error(
      `Invalid RESUME_STORAGE_PROVIDER "${value}". Expected one of: local, gridfs, r2.`
    );
  }
  return value;
}

function parseR2Endpoint(rawEndpoint, accountId) {
  const explicit = String(rawEndpoint ?? '').trim().replace(/\/+$/, '');
  const candidate = explicit || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  if (!candidate) return '';

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Invalid R2_ENDPOINT environment variable. Must be a valid HTTPS URL.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Invalid R2_ENDPOINT environment variable. Must use HTTPS.');
  }
  return parsed.origin;
}

const defaultResumeStorageDir = path.resolve(currentDir, '../../storage/resumes');
const rawResumeStorageDir = (process.env.RESUME_STORAGE_DIR || '').trim();
const resumeStorageDir = rawResumeStorageDir
  ? path.resolve(rawResumeStorageDir)
  : defaultResumeStorageDir;
const resumeMaxFileSizeMb = parsePositiveInt(
  process.env.RESUME_MAX_FILE_SIZE_MB,
  5,
  'RESUME_MAX_FILE_SIZE_MB',
  1,
  20
);
const resumeMaxFileSizeBytes = resumeMaxFileSizeMb * 1024 * 1024;

export function parseR2BucketName(rawBucket) {
  const value = String(rawBucket ?? '').trim();
  if (!value) return '';
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(value)) {
    throw new Error(
      'Invalid R2_BUCKET_NAME format. Use 3-63 lowercase letters, numbers, hyphens, or dots.'
    );
  }
  return value;
}

const r2AccountId = (process.env.R2_ACCOUNT_ID || '').trim();
const r2AccessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
const r2SecretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
const r2BucketName = parseR2BucketName(process.env.R2_BUCKET_NAME);
const r2Endpoint = parseR2Endpoint(process.env.R2_ENDPOINT, r2AccountId);
const r2TimeoutMs = parsePositiveInt(
  process.env.R2_TIMEOUT_MS,
  15000,
  'R2_TIMEOUT_MS',
  3000,
  60000
);
const isR2Configured = Boolean(
  r2Endpoint && r2AccessKeyId && r2SecretAccessKey && r2BucketName
);
const resumeStorageProvider = parseStorageProvider(process.env.RESUME_STORAGE_PROVIDER, {
  nodeEnv,
  isR2Configured,
  isMongoConfigured: Boolean(mongoUri),
});

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const geminiModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
if (geminiModel && !/^[a-zA-Z0-9._-]+$/.test(geminiModel)) {
  throw new Error('Invalid GEMINI_MODEL format.');
}
const aiRequestTimeoutMs = parsePositiveInt(
  process.env.AI_REQUEST_TIMEOUT_MS,
  20000,
  'AI_REQUEST_TIMEOUT_MS',
  5000,
  60000
);
const jobAnalysisMaxJdLength = parsePositiveInt(
  process.env.JOB_ANALYSIS_MAX_JD_LENGTH,
  20000,
  'JOB_ANALYSIS_MAX_JD_LENGTH',
  1000,
  50000
);

export const env = Object.freeze({
  serverEnvPath,
  nodeEnv,
  port,
  trustProxy,
  clientOrigins,
  mongoUri,
  isMongoConfigured: Boolean(mongoUri),
  isProduction: nodeEnv === 'production',

  accessTokenSecret,
  refreshTokenSecret,
  accessTokenExpiry,
  refreshTokenExpiry,
  accessTokenTtlSeconds,
  refreshTokenTtlSeconds,
  isTokenAuthConfigured: Boolean(accessTokenSecret && refreshTokenSecret),

  googleClientId,
  googleClientSecret,
  googleAllowedRedirectUris,
  isGoogleAuthConfigured: Boolean(
    googleClientId && googleClientSecret && googleAllowedRedirectUris.length > 0
  ),

  resendApiKey,
  emailFrom,
  isEmailOtpConfigured: Boolean(resendApiKey && emailFrom),

  otpExpiryMinutes,
  otpResendCooldownSeconds,
  otpMaxAttempts,
  otpMaxPerHour,
  otpRateLimitWindowMs,
  otpMaxPerEmailWindow,
  otpIpMaxPerWindow,
  otpVerifyIpMaxPerWindow,
  otpHourlyRetryAfterSeconds,

  resumeStorageDir,
  resumeStorageProvider,
  resumeMaxFileSizeMb,
  resumeMaxFileSizeBytes,
  isR2Configured,
  r2: Object.freeze({
    accountId: r2AccountId,
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    bucketName: r2BucketName,
    endpoint: r2Endpoint,
    timeoutMs: r2TimeoutMs,
  }),

  geminiApiKey,
  geminiModel,
  aiRequestTimeoutMs,
  jobAnalysisMaxJdLength,
  isAiAnalysisConfigured: Boolean(geminiApiKey),
});
