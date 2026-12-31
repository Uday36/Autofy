import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { RESUME_ALLOWED_EXTENSIONS, RESUME_MIME_TYPES } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;
const ALLOWED_EXTENSION_SET = new Set(RESUME_ALLOWED_EXTENSIONS);
const GRIDFS_KEY_PREFIX = 'gridfs:';
const GRIDFS_BUCKET_NAME = 'resumes';
const R2_KEY_PREFIX = 'r2:';
const OBJECT_KEY_REGEX =
  /^[a-f0-9]{24}\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(pdf|docx)$/i;
const R2_REGION = 'auto';
const R2_SERVICE = 's3';

const MIME_BY_EXT = Object.freeze({
  pdf: RESUME_MIME_TYPES.PDF,
  docx: RESUME_MIME_TYPES.DOCX,
});

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function encodeRfc3986(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) =>
    `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeObjectPath(bucketName, objectKey) {
  const bucketPart = encodeRfc3986(bucketName);
  const keyParts = objectKey.split('/').map(encodeRfc3986).join('/');
  return `/${bucketPart}/${keyParts}`;
}

function formatAmzDate(now = new Date()) {
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

function getDefaultGridFsBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new AppError(
      503,
      'Database is currently unavailable for private resume storage.',
      { code: 'DATABASE_UNAVAILABLE' }
    );
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: GRIDFS_BUCKET_NAME,
  });
}

function assertR2Configured(r2Config) {
  if (
    !r2Config?.endpoint ||
    !r2Config?.bucketName ||
    !r2Config?.accessKeyId ||
    !r2Config?.secretAccessKey
  ) {
    throw new AppError(
      503,
      'Private cloud resume storage (Cloudflare R2) is not configured on the server.',
      { code: 'STORAGE_NOT_CONFIGURED' }
    );
  }
}

export function isGridFsStorageKey(storageKey) {
  return typeof storageKey === 'string' && storageKey.startsWith(GRIDFS_KEY_PREFIX);
}

export function isR2StorageKey(storageKey) {
  return typeof storageKey === 'string' && storageKey.startsWith(R2_KEY_PREFIX);
}

/**
 * Validates and unwraps a `gridfs:<userId>/<uuid>.<ext>` storage reference.
 */
export function parseGridFsStorageKey(storageKey) {
  if (!isGridFsStorageKey(storageKey) || storageKey.includes('\0')) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  const objectKey = storageKey.slice(GRIDFS_KEY_PREFIX.length).replace(/\\/g, '/').trim();
  if (!OBJECT_KEY_REGEX.test(objectKey)) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  return objectKey;
}

/**
 * Validates and unwraps an `r2:<userId>/<uuid>.<ext>` storage reference.
 * Rejects traversal, null bytes, unexpected extensions, and malformed paths.
 */
export function parseR2StorageKey(storageKey) {
  if (!isR2StorageKey(storageKey) || storageKey.includes('\0')) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  const objectKey = storageKey.slice(R2_KEY_PREFIX.length).replace(/\\/g, '/').trim();
  if (!OBJECT_KEY_REGEX.test(objectKey)) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  return objectKey;
}

/**
 * Builds AWS Signature V4 (`AWS4-HMAC-SHA256`) headers for optional Cloudflare R2
 * S3-compatible REST requests using Node's built-in `crypto`.
 */
export function buildR2SignedHeaders({
  method,
  endpoint,
  bucketName,
  objectKey,
  accessKeyId,
  secretAccessKey,
  body = null,
  contentType = '',
  now = new Date(),
}) {
  const url = new URL(endpoint);
  const host = url.host;
  const canonicalUri = encodeObjectPath(bucketName, objectKey);
  const { amzDate, dateStamp } = formatAmzDate(now);
  const payloadHash = body ? sha256Hex(body) : sha256Hex('');

  const headerMap = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  if (contentType) {
    headerMap['content-type'] = contentType;
  }

  const sortedNames = Object.keys(headerMap).sort();
  const canonicalHeaders = sortedNames.map((k) => `${k}:${headerMap[k]}\n`).join('');
  const signedHeaders = sortedNames.join(';');

  const canonicalRequest = [
    method.toUpperCase(),
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${R2_REGION}/${R2_SERVICE}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, R2_REGION);
  const kService = hmacSha256(kRegion, R2_SERVICE);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const requestHeaders = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (contentType) {
    requestHeaders['content-type'] = contentType;
  }

  return {
    url: `${url.origin}${canonicalUri}`,
    headers: requestHeaders,
  };
}

export function resolveActiveStorageProvider(config = env, overrideProvider = null) {
  if (overrideProvider) {
    return overrideProvider;
  }
  if (config.isProduction) {
    // Production must NEVER use ephemeral local disk for permanent user resumes.
    if (config.resumeStorageProvider === 'local') {
      throw new AppError(
        503,
        'Ephemeral local resume storage is disabled in production. Configure "gridfs" (MongoDB Atlas) or "r2".',
        { code: 'STORAGE_NOT_CONFIGURED' }
      );
    }
    if (config.resumeStorageProvider === 'r2') {
      if (!config.isR2Configured) {
        throw new AppError(
          503,
          'Cloudflare R2 private storage credentials are missing.',
          { code: 'STORAGE_NOT_CONFIGURED' }
        );
      }
      return 'r2';
    }
    return 'gridfs';
  }

  if (config.resumeStorageProvider === 'gridfs') return 'gridfs';
  if (config.resumeStorageProvider === 'r2') return 'r2';
  return 'local';
}

async function sendR2Request({
  method,
  objectKey,
  r2Config,
  body = null,
  contentType = '',
  fetchImpl = globalThis.fetch,
}) {
  assertR2Configured(r2Config);

  const { url, headers } = buildR2SignedHeaders({
    method,
    endpoint: r2Config.endpoint,
    bucketName: r2Config.bucketName,
    objectKey,
    accessKeyId: r2Config.accessKeyId,
    secretAccessKey: r2Config.secretAccessKey,
    body,
    contentType,
  });

  const timeoutMs = Number(r2Config.timeoutMs) || 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetchImpl(url, {
      method: method.toUpperCase(),
      headers,
      body: body || undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const isTimeout = error?.name === 'AbortError';
    console.error(`[storage:r2] ${method.toUpperCase()} request failed (${isTimeout ? 'timeout' : 'network_error'}).`);
    throw new AppError(
      isTimeout ? 504 : 502,
      isTimeout
        ? 'Cloud resume storage request timed out.'
        : 'Unable to reach private cloud resume storage.',
      { code: isTimeout ? 'STORAGE_TIMEOUT' : 'STORAGE_ERROR' }
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves a legacy local storage key strictly inside the configured private storage directory.
 * Rejects path traversal attempts, absolute paths, and null bytes.
 */
export function resolveSafeStoragePath(storageKey, baseDir = env.resumeStorageDir) {
  if (typeof storageKey !== 'string' || !storageKey.trim() || storageKey.includes('\0')) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  const normalizedKey = storageKey.replace(/\\/g, '/').trim();
  if (
    isR2StorageKey(normalizedKey) ||
    isGridFsStorageKey(normalizedKey) ||
    path.isAbsolute(normalizedKey) ||
    normalizedKey.startsWith('/')
  ) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, normalizedKey);
  const relative = path.relative(resolvedBase, resolvedTarget);

  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new AppError(400, 'Invalid resume storage reference.', {
      code: 'INVALID_STORAGE_KEY',
    });
  }

  return resolvedTarget;
}

export async function saveResumeFile(
  { userId, extension, buffer },
  {
    baseDir = env.resumeStorageDir,
    provider = null,
    r2Config = env.r2,
    config = env,
    gridFsBucket = null,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  const safeUserId = String(userId || '').trim();
  if (!OBJECT_ID_REGEX.test(safeUserId)) {
    throw new AppError(400, 'Invalid user identifier.', { code: 'INVALID_USER_ID' });
  }

  const safeExt = String(extension || '').trim().toLowerCase();
  if (!ALLOWED_EXTENSION_SET.has(safeExt)) {
    throw new AppError(400, 'Unsupported resume file extension.', {
      code: 'INVALID_FILE_TYPE',
    });
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError(400, 'Resume file is empty.', { code: 'EMPTY_FILE' });
  }

  // Always store under a random UUID key — never use user-supplied filenames.
  const objectKey = `${safeUserId}/${crypto.randomUUID()}.${safeExt}`;
  const activeProvider = resolveActiveStorageProvider(config, provider);

  if (activeProvider === 'gridfs') {
    const bucket = gridFsBucket || getDefaultGridFsBucket();
    await new Promise((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(objectKey, {
        metadata: {
          userId: safeUserId,
          extension: safeExt,
          contentType: MIME_BY_EXT[safeExt] || 'application/octet-stream',
        },
      });
      uploadStream.once('finish', resolve);
      uploadStream.once('error', () => {
        reject(
          new AppError(502, 'Failed to store resume securely in private database storage.', {
            code: 'STORAGE_WRITE_FAILED',
          })
        );
      });
      uploadStream.end(buffer);
    });
    return { storageKey: `${GRIDFS_KEY_PREFIX}${objectKey}` };
  }

  if (activeProvider === 'r2') {
    const response = await sendR2Request({
      method: 'PUT',
      objectKey,
      r2Config,
      body: buffer,
      contentType: MIME_BY_EXT[safeExt] || 'application/octet-stream',
      fetchImpl,
    });

    if (!response.ok) {
      console.error(`[storage:r2] PUT failed with HTTP ${response.status}.`);
      throw new AppError(502, 'Failed to store resume securely in cloud storage.', {
        code: 'STORAGE_WRITE_FAILED',
      });
    }

    return { storageKey: `${R2_KEY_PREFIX}${objectKey}` };
  }

  const targetPath = resolveSafeStoragePath(objectKey, baseDir);
  const userDir = path.dirname(targetPath);

  await fsp.mkdir(userDir, { recursive: true });
  await fsp.writeFile(targetPath, buffer, { flag: 'wx' });

  return { storageKey: objectKey };
}

export async function openResumeReadStream(
  storageKey,
  {
    baseDir = env.resumeStorageDir,
    config = env,
    r2Config = env.r2,
    gridFsBucket = null,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  if (isGridFsStorageKey(storageKey)) {
    const objectKey = parseGridFsStorageKey(storageKey);
    const bucket = gridFsBucket || getDefaultGridFsBucket();
    const files = await bucket.find({ filename: objectKey }).limit(1).toArray();
    if (!files || files.length === 0) {
      throw new AppError(404, 'Resume file was not found in private storage.', {
        code: 'RESUME_FILE_MISSING',
      });
    }
    return bucket.openDownloadStream(files[0]._id);
  }

  if (isR2StorageKey(storageKey)) {
    const objectKey = parseR2StorageKey(storageKey);
    const response = await sendR2Request({
      method: 'GET',
      objectKey,
      r2Config,
      fetchImpl,
    });

    if (response.status === 404) {
      throw new AppError(404, 'Resume file was not found in private storage.', {
        code: 'RESUME_FILE_MISSING',
      });
    }

    if (!response.ok) {
      console.error(`[storage:r2] GET failed with HTTP ${response.status}.`);
      throw new AppError(502, 'Unable to read resume from private cloud storage.', {
        code: 'STORAGE_READ_FAILED',
      });
    }

    if (!response.body) {
      throw new AppError(502, 'Cloud storage returned an empty response body.', {
        code: 'STORAGE_READ_FAILED',
      });
    }

    return typeof response.body.getReader === 'function'
      ? Readable.fromWeb(response.body)
      : response.body;
  }

  // Backward-compatible read for legacy local resume files (never deletes them).
  const targetPath = resolveSafeStoragePath(storageKey, baseDir);

  let stat;
  try {
    stat = await fsp.stat(targetPath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      const msg = config?.isProduction
        ? 'Resume file was not found in private storage. It appears to reference local disk storage that is unavailable in production — please re-upload your resume.'
        : 'Resume file was not found in private storage.';
      throw new AppError(404, msg, {
        code: 'RESUME_FILE_MISSING',
        ...(config?.isProduction ? { details: { reason: 'LOCAL_KEY_UNAVAILABLE_IN_PRODUCTION' } } : {}),
      });
    }
    throw error;
  }

  if (!stat.isFile()) {
    throw new AppError(404, 'Resume file was not found in private storage.', {
      code: 'RESUME_FILE_MISSING',
    });
  }

  return fs.createReadStream(targetPath);
}

export async function deleteResumeFile(
  storageKey,
  {
    baseDir = env.resumeStorageDir,
    r2Config = env.r2,
    gridFsBucket = null,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  if (!storageKey) {
    return;
  }

  if (isGridFsStorageKey(storageKey)) {
    const objectKey = parseGridFsStorageKey(storageKey);
    const bucket = gridFsBucket || getDefaultGridFsBucket();
    const files = await bucket.find({ filename: objectKey }).toArray();
    for (const file of files || []) {
      await bucket.delete(file._id);
    }
    return;
  }

  if (isR2StorageKey(storageKey)) {
    const objectKey = parseR2StorageKey(storageKey);
    const response = await sendR2Request({
      method: 'DELETE',
      objectKey,
      r2Config,
      fetchImpl,
    });

    if (!response.ok && response.status !== 404) {
      console.warn(`[storage:r2] DELETE failed with HTTP ${response.status}.`);
    }
    return;
  }

  const targetPath = resolveSafeStoragePath(storageKey, baseDir);
  try {
    await fsp.unlink(targetPath);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.warn('[storage] Failed to remove old resume file during cleanup.');
      return;
    }
  }

  // Best-effort cleanup of empty per-user directory (never removes baseDir or non-empty dirs).
  const userDir = path.dirname(targetPath);
  const resolvedBase = path.resolve(baseDir);
  if (path.resolve(userDir) !== resolvedBase) {
    try {
      await fsp.rmdir(userDir);
    } catch {
      // Ignore ENOENT/ENOTEMPTY/EEXIST.
    }
  }
}
