import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { evaluateProductionReadiness, parseR2BucketName } from '../src/config/env.js';
import { deleteUserAccount } from '../src/services/accountService.js';
import {
  deleteCurrentResume,
  getCurrentResumeDownload,
  uploadOrReplaceResume,
} from '../src/services/resumeService.js';
import {
  buildR2SignedHeaders,
  deleteResumeFile,
  isR2StorageKey,
  openResumeReadStream,
  parseR2StorageKey,
  resolveActiveStorageProvider,
  saveResumeFile,
} from '../src/services/storageService.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionSrcDir = path.resolve(currentDir, '../../extension/src');

const FAKE_R2_CONFIG = Object.freeze({
  accountId: '0123456789abcdef0123456789abcdef',
  accessKeyId: 'fake_r2_access_key_id',
  secretAccessKey: 'fake_r2_secret_access_key',
  bucketName: 'autofy-resumes-test',
  endpoint: 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com',
  timeoutMs: 5000,
});

async function readStreamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

describe('Priority 9B — Cloudflare R2 SigV4 private storage', () => {
  it('signs private S3-compatible requests with AWS4-HMAC-SHA256 and zero public URLs', () => {
    const body = Buffer.from('%PDF-1.4 sample');
    const { url, headers } = buildR2SignedHeaders({
      method: 'PUT',
      endpoint: FAKE_R2_CONFIG.endpoint,
      bucketName: FAKE_R2_CONFIG.bucketName,
      objectKey: '507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf',
      accessKeyId: FAKE_R2_CONFIG.accessKeyId,
      secretAccessKey: FAKE_R2_CONFIG.secretAccessKey,
      body,
      contentType: 'application/pdf',
      now: new Date('2026-12-27T00:00:00.000Z'),
    });

    assert.equal(
      url,
      'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com/autofy-resumes-test/507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf'
    );
    assert.equal(url.includes('.r2.dev'), false);
    assert.match(headers.Authorization, /^AWS4-HMAC-SHA256 Credential=fake_r2_access_key_id\/20261227\/auto\/s3\/aws4_request/);
    assert.match(headers['x-amz-content-sha256'], /^[a-f0-9]{64}$/);
    assert.equal(headers['content-type'], 'application/pdf');
    assert.equal(headers['x-amz-date'], '20261227T000000Z');
  });

  it('uploads, streams back, and deletes private R2 objects scoped strictly per userId', async () => {
    const userA = '507f1f77bcf86cd799439011';
    const userB = '507f1f77bcf86cd799439022';
    const objects = new Map();
    const calls = [];

    const mockFetch = async (url, init) => {
      calls.push({ method: init.method, url, headers: init.headers });
      if (init.method === 'PUT') {
        objects.set(url, Buffer.from(init.body));
        return new Response(null, { status: 200 });
      }
      if (init.method === 'GET') {
        const stored = objects.get(url);
        if (!stored) return new Response(null, { status: 404 });
        return new Response(stored, { status: 200 });
      }
      if (init.method === 'DELETE') {
        const existed = objects.delete(url);
        return new Response(null, { status: existed ? 204 : 404 });
      }
      return new Response(null, { status: 405 });
    };

    const pdfBytes = Buffer.from('%PDF-1.4\nhello user A');
    const savedA = await saveResumeFile(
      { userId: userA, extension: 'pdf', buffer: pdfBytes },
      { provider: 'r2', r2Config: FAKE_R2_CONFIG, fetchImpl: mockFetch }
    );
    const savedB = await saveResumeFile(
      { userId: userB, extension: 'docx', buffer: Buffer.from('PK\x03\x04userB') },
      { provider: 'r2', r2Config: FAKE_R2_CONFIG, fetchImpl: mockFetch }
    );

    assert.equal(isR2StorageKey(savedA.storageKey), true);
    assert.ok(savedA.storageKey.startsWith(`r2:${userA}/`));
    assert.ok(savedB.storageKey.startsWith(`r2:${userB}/`));
    assert.notEqual(savedA.storageKey, savedB.storageKey);

    const streamA = await openResumeReadStream(savedA.storageKey, {
      r2Config: FAKE_R2_CONFIG,
      fetchImpl: mockFetch,
    });
    const downloadedA = await readStreamToBuffer(streamA);
    assert.deepEqual(downloadedA, pdfBytes);

    // Deleting user A's object must leave user B's object untouched.
    await deleteResumeFile(savedA.storageKey, {
      r2Config: FAKE_R2_CONFIG,
      fetchImpl: mockFetch,
    });
    await assert.rejects(
      () => openResumeReadStream(savedA.storageKey, { r2Config: FAKE_R2_CONFIG, fetchImpl: mockFetch }),
      (err) => err?.statusCode === 404 && err?.code === 'RESUME_FILE_MISSING'
    );
    const streamB = await openResumeReadStream(savedB.storageKey, {
      r2Config: FAKE_R2_CONFIG,
      fetchImpl: mockFetch,
    });
    assert.ok((await readStreamToBuffer(streamB)).length > 0);

    // Deleting already-missing object is idempotent.
    await deleteResumeFile(savedA.storageKey, {
      r2Config: FAKE_R2_CONFIG,
      fetchImpl: mockFetch,
    });
    assert.equal(calls.filter((c) => c.method === 'DELETE').length, 2);
  });

  it('rejects malformed or traversal R2 keys', () => {
    for (const badKey of [
      'r2:../secret.pdf',
      'r2:507f1f77bcf86cd799439011/../../etc/passwd',
      'r2:507f1f77bcf86cd799439011/not-a-uuid.pdf',
      'r2:507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.exe',
      'r2:507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf\0',
      '507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf',
    ]) {
      assert.throws(
        () => parseR2StorageKey(badKey),
        (err) => err?.statusCode === 400 && err?.code === 'INVALID_STORAGE_KEY',
        `Expected rejection for ${badKey}`
      );
    }
  });

  it('handles missing R2 config safely and blocks silent local fallback in production', async () => {
    assert.equal(
      resolveActiveStorageProvider({ isProduction: false, resumeStorageProvider: 'local', isR2Configured: false }),
      'local'
    );
    assert.throws(
      () =>
        resolveActiveStorageProvider({
          isProduction: true,
          resumeStorageProvider: 'local',
          isR2Configured: false,
        }),
      (err) => err?.statusCode === 503 && err?.code === 'STORAGE_NOT_CONFIGURED'
    );
    assert.throws(
      () =>
        resolveActiveStorageProvider({
          isProduction: true,
          resumeStorageProvider: 'r2',
          isR2Configured: false,
        }),
      (err) => err?.statusCode === 503 && err?.code === 'STORAGE_NOT_CONFIGURED'
    );

    const readiness = evaluateProductionReadiness({
      nodeEnv: 'production',
      isMongoConfigured: true,
      isTokenAuthConfigured: true,
      clientOrigins: ['chrome-extension://abcdefghijklmnop'],
      resumeStorageProvider: 'r2',
      isR2Configured: false,
    });
    assert.ok(readiness.fatalErrors.some((msg) => /Cloudflare R2/i.test(msg)));

    const localReadiness = evaluateProductionReadiness({
      nodeEnv: 'production',
      isMongoConfigured: true,
      isTokenAuthConfigured: true,
      clientOrigins: ['chrome-extension://abcdefghijklmnop'],
      resumeStorageProvider: 'local',
      isR2Configured: false,
    });
    assert.ok(localReadiness.fatalErrors.some((msg) => /RESUME_STORAGE_PROVIDER/i.test(msg)));

    await assert.rejects(
      () =>
        saveResumeFile(
          { userId: '507f1f77bcf86cd799439011', extension: 'pdf', buffer: Buffer.from('%PDF-1.4') },
          { provider: 'r2', r2Config: {} }
        ),
      (err) => err?.statusCode === 503 && err?.code === 'STORAGE_NOT_CONFIGURED'
    );
  });

  it('maps R2 HTTP errors, network failures, and timeouts cleanly without leaking secrets', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const r2Key = `r2:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`;

    await assert.rejects(
      () =>
        saveResumeFile(
          { userId, extension: 'pdf', buffer: Buffer.from('%PDF-1.4') },
          { provider: 'r2', r2Config: FAKE_R2_CONFIG, fetchImpl: async () => new Response('denied', { status: 403 }) }
        ),
      (err) => err?.statusCode === 502 && err?.code === 'STORAGE_WRITE_FAILED'
    );

    await assert.rejects(
      () =>
        openResumeReadStream(r2Key, {
          r2Config: FAKE_R2_CONFIG,
          fetchImpl: async () => new Response('err', { status: 500 }),
        }),
      (err) => err?.statusCode === 502 && err?.code === 'STORAGE_READ_FAILED'
    );

    await assert.rejects(
      () =>
        openResumeReadStream(r2Key, {
          r2Config: FAKE_R2_CONFIG,
          fetchImpl: async () => {
            const err = new Error('network down');
            err.name = 'TypeError';
            throw err;
          },
        }),
      (err) => err?.statusCode === 502 && err?.code === 'STORAGE_ERROR'
    );

    await assert.rejects(
      () =>
        openResumeReadStream(r2Key, {
          r2Config: FAKE_R2_CONFIG,
          fetchImpl: async () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            throw err;
          },
        }),
      (err) => err?.statusCode === 504 && err?.code === 'STORAGE_TIMEOUT'
    );
  });

  it('preserves backward-compatible legacy local file reads while routing new uploads to R2', async () => {
    const tmpBase = await fsp.mkdtemp(path.join(os.tmpdir(), 'autofy-r2-compat-'));
    try {
      const userId = '507f1f77bcf86cd799439011';
      const legacyBuf = Buffer.from('%PDF-1.4 legacy local');

      const legacySaved = await saveResumeFile(
        { userId, extension: 'pdf', buffer: legacyBuf },
        { baseDir: tmpBase, provider: 'local' }
      );
      assert.equal(isR2StorageKey(legacySaved.storageKey), false);

      // Even with R2 configured, legacy local key still streams from local disk untouched.
      const legacyStream = await openResumeReadStream(legacySaved.storageKey, {
        baseDir: tmpBase,
        r2Config: FAKE_R2_CONFIG,
      });
      assert.deepEqual(await readStreamToBuffer(legacyStream), legacyBuf);

      const newR2Saved = await saveResumeFile(
        { userId, extension: 'pdf', buffer: Buffer.from('%PDF-1.4 new r2') },
        {
          baseDir: tmpBase,
          provider: 'r2',
          r2Config: FAKE_R2_CONFIG,
          fetchImpl: async () => new Response(null, { status: 200 }),
        }
      );
      assert.equal(isR2StorageKey(newR2Saved.storageKey), true);

      // Legacy file remains on disk untouched until explicit deletion/migration cleanup.
      const checkLegacyAgain = await openResumeReadStream(legacySaved.storageKey, {
        baseDir: tmpBase,
        r2Config: FAKE_R2_CONFIG,
      });
      assert.deepEqual(await readStreamToBuffer(checkLegacyAgain), legacyBuf);

      await deleteResumeFile(legacySaved.storageKey, { baseDir: tmpBase });
    } finally {
      await fsp.rm(tmpBase, { recursive: true, force: true });
    }
  });

  it('passes R2 storedFileKey to deleteFile during permanent account deletion (DB-first)', async () => {
    const userId = new mongoose.Types.ObjectId();
    const r2Key = `r2:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`;
    const order = [];
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    const noopDelete = () => ({ deleteMany: async () => ({ deletedCount: 1 }) });
    try {
      const result = await deleteUserAccount(
        { userId },
        {
          UserModel: {
            findById: () => ({ lean: async () => ({ _id: userId, email: 'del@example.com' }) }),
            deleteOne: async () => {
              order.push('db_user_deleted');
            },
          },
          ResumeModel: {
            findOne: () => ({ select: () => ({ lean: async () => ({ storedFileKey: r2Key }) }) }),
            deleteMany: async () => {
              order.push('db_resume_deleted');
            },
          },
          SessionModel: noopDelete(),
          OtpModel: noopDelete(),
          ProfileModel: noopDelete(),
          AnalysisModel: noopDelete(),
          OptimizedModel: noopDelete(),
          CoverLetterModel: noopDelete(),
          AnswerMemoryModel: noopDelete(),
          PersonalQuestionModel: noopDelete(),
          PersonalAnswerModel: noopDelete(),
          QuestionAnswerLinkModel: noopDelete(),
          AutomationTaskModel: noopDelete(),
          EmailSendRecordModel: noopDelete(),
          deleteFile: async (key) => {
            order.push(`r2_delete:${key}`);
          },
        }
      );

      assert.equal(result.deleted, true);
      assert.ok(order.indexOf('db_user_deleted') < order.indexOf(`r2_delete:${r2Key}`));
    } finally {
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  it('never references R2 credentials anywhere inside extension source code', () => {
    const walk = (dir) => {
      let files = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files = files.concat(walk(full));
        else if (/\.(js|jsx)$/.test(entry.name)) files.push(full);
      }
      return files;
    };

    for (const filePath of walk(extensionSrcDir)) {
      const src = fs.readFileSync(filePath, 'utf8');
      assert.doesNotMatch(
        src,
        /R2_ACCESS_KEY_ID|R2_SECRET_ACCESS_KEY|R2_ACCOUNT_ID/,
        `Extension file must never reference R2 credentials: ${filePath}`
      );
    }
  });

  it('supports Readable.fromWeb cleanly for streaming R2 GET bodies', async () => {
    const payload = Buffer.from('%PDF-1.4 streamed');
    const webStream = new ReadableStream({
      start(controller) {
        controller.enqueue(payload);
        controller.close();
      },
    });
    const stream = await openResumeReadStream(
      'r2:507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf',
      {
        r2Config: FAKE_R2_CONFIG,
        fetchImpl: async () => new Response(webStream, { status: 200 }),
      }
    );
    assert.ok(stream instanceof Readable);
    assert.deepEqual(await readStreamToBuffer(stream), payload);
  });

  it('validates R2_BUCKET_NAME strictly and keeps resumeService resilient to cleanup failures', async () => {
    assert.equal(parseR2BucketName(''), '');
    assert.equal(parseR2BucketName('autofy-resumes-prod'), 'autofy-resumes-prod');
    assert.throws(() => parseR2BucketName('<your-bucket>'), /R2_BUCKET_NAME/);
    assert.throws(() => parseR2BucketName('Bad Uppercase'), /R2_BUCKET_NAME/);
    assert.throws(() => parseR2BucketName('bucket/with/slash'), /R2_BUCKET_NAME/);

    const userId = new mongoose.Types.ObjectId();
    const dbErr = new Error('DB write failed');
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    let capturedSaveOpts = null;
    try {
      const customConfig = {
        resumeStorageDir: '/tmp/custom',
        resumeMaxFileSizeBytes: 5 * 1024 * 1024,
        resumeStorageProvider: 'r2',
        isProduction: false,
        isR2Configured: true,
        r2: FAKE_R2_CONFIG,
      };
      // Rollback delete failure must NOT mask the original DB error.
      await assert.rejects(
        () =>
          uploadOrReplaceResume(
            {
              userId,
              file: {
                originalname: 'resume.pdf',
                mimetype: 'application/pdf',
                buffer: Buffer.from('%PDF-1.4\nhello'),
              },
            },
            {
              config: customConfig,
              extractText: async () => 'hello',
              parseText: () => ({ parsedData: {}, missingFields: [] }),
              saveFile: async (_args, opts) => {
                capturedSaveOpts = opts;
                return { storageKey: `r2:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf` };
              },
              deleteFile: async () => {
                throw new Error('R2 cleanup failed');
              },
              ResumeModel: {
                findOne: () => ({ select: () => null }),
                findOneAndUpdate: async () => {
                  throw dbErr;
                },
              },
            }
          ),
        (err) => err === dbErr
      );
      assert.equal(capturedSaveOpts.config, customConfig);
      assert.equal(capturedSaveOpts.r2Config, FAKE_R2_CONFIG);

      // Forward custom config into download stream.
      let capturedOpenOpts = null;
      await getCurrentResumeDownload(
        { userId },
        {
          config: customConfig,
          ResumeModel: {
            findOne: () => ({
              select: () => ({
                lean: async () => ({
                  storedFileKey: `r2:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`,
                  originalFileName: 'resume.pdf',
                  mimeType: 'application/pdf',
                  fileSizeBytes: 12,
                }),
              }),
            }),
          },
          openStream: async (_key, opts) => {
            capturedOpenOpts = opts;
            return Readable.from([Buffer.from('%PDF-1.4')]);
          },
        }
      );
      assert.equal(capturedOpenOpts.r2Config, FAKE_R2_CONFIG);

      // Post-DB-delete storage outage must NOT fail deleteCurrentResume.
      const delRes = await deleteCurrentResume(
        { userId },
        {
          config: customConfig,
          ResumeModel: {
            findOneAndDelete: () => ({
              select: () => ({
                lean: async () => ({
                  storedFileKey: `r2:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`,
                }),
              }),
            }),
          },
          deleteFile: async () => {
            throw new Error('R2 temporarily unreachable');
          },
        }
      );
      assert.equal(delRes.ok, true);
    } finally {
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });
});
