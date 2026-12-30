import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { evaluateProductionReadiness } from '../src/config/env.js';
import { deleteUserAccount } from '../src/services/accountService.js';
import {
  deleteResumeFile,
  isGridFsStorageKey,
  openResumeReadStream,
  parseGridFsStorageKey,
  resolveActiveStorageProvider,
  saveResumeFile,
} from '../src/services/storageService.js';

function makeFakeGridFsBucket() {
  const files = new Map();
  let nextId = 1;

  return {
    _files: files,
    openUploadStream(filename, options = {}) {
      const chunks = [];
      const stream = new PassThrough();
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('end', () => {
        const id = `file_${nextId++}`;
        files.set(id, {
          _id: id,
          filename,
          metadata: options.metadata || {},
          buffer: Buffer.concat(chunks),
        });
      });
      return stream;
    },
    find(query = {}) {
      const matches = Array.from(files.values()).filter(
        (doc) => !query.filename || doc.filename === query.filename
      );
      return {
        limit(n) {
          return {
            async toArray() {
              return matches.slice(0, n);
            },
          };
        },
        async toArray() {
          return matches;
        },
      };
    },
    openDownloadStream(id) {
      const doc = files.get(id);
      return Readable.from(doc ? [doc.buffer] : []);
    },
    async delete(id) {
      files.delete(id);
    },
  };
}

async function readStreamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

describe('Priority 11 — Card-free MongoDB GridFS private resume storage', () => {
  it('uploads, streams back, isolates per userId, and deletes GridFS objects idempotently', async () => {
    const bucket = makeFakeGridFsBucket();
    const userA = '507f1f77bcf86cd799439011';
    const userB = '507f1f77bcf86cd799439022';
    const pdfA = Buffer.from('%PDF-1.4\nuser A private resume');
    const docxB = Buffer.from('PK\x03\x04user B private resume');

    const savedA = await saveResumeFile(
      { userId: userA, extension: 'pdf', buffer: pdfA },
      { provider: 'gridfs', gridFsBucket: bucket }
    );
    const savedB = await saveResumeFile(
      { userId: userB, extension: 'docx', buffer: docxB },
      { provider: 'gridfs', gridFsBucket: bucket }
    );

    assert.equal(isGridFsStorageKey(savedA.storageKey), true);
    assert.ok(savedA.storageKey.startsWith(`gridfs:${userA}/`));
    assert.ok(savedB.storageKey.startsWith(`gridfs:${userB}/`));

    const streamA = await openResumeReadStream(savedA.storageKey, { gridFsBucket: bucket });
    assert.deepEqual(await readStreamToBuffer(streamA), pdfA);

    await deleteResumeFile(savedA.storageKey, { gridFsBucket: bucket });
    await assert.rejects(
      () => openResumeReadStream(savedA.storageKey, { gridFsBucket: bucket }),
      (err) => err?.statusCode === 404 && err?.code === 'RESUME_FILE_MISSING'
    );

    // User B file remains untouched.
    const streamB = await openResumeReadStream(savedB.storageKey, { gridFsBucket: bucket });
    assert.deepEqual(await readStreamToBuffer(streamB), docxB);

    // Deleting missing GridFS file is idempotent.
    await deleteResumeFile(savedA.storageKey, { gridFsBucket: bucket });
  });

  it('rejects malformed or traversal GridFS keys', () => {
    for (const badKey of [
      'gridfs:../secret.pdf',
      'gridfs:507f1f77bcf86cd799439011/../../etc/passwd',
      'gridfs:507f1f77bcf86cd799439011/not-a-uuid.pdf',
      'gridfs:507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.exe',
      'gridfs:507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf\0',
      '507f1f77bcf86cd799439011/123e4567-e89b-12d3-a456-426614174000.pdf',
    ]) {
      assert.throws(
        () => parseGridFsStorageKey(badKey),
        (err) => err?.statusCode === 400 && err?.code === 'INVALID_STORAGE_KEY',
        `Expected rejection for ${badKey}`
      );
    }
  });

  it('allows card-free GridFS in production without R2 and still blocks ephemeral local disk', async () => {
    assert.equal(
      resolveActiveStorageProvider({
        isProduction: true,
        resumeStorageProvider: 'gridfs',
        isR2Configured: false,
      }),
      'gridfs'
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

    const gridFsProd = evaluateProductionReadiness({
      nodeEnv: 'production',
      isMongoConfigured: true,
      isTokenAuthConfigured: true,
      clientOrigins: ['chrome-extension://abcdefghijklmnop'],
      resumeStorageProvider: 'gridfs',
      isR2Configured: false,
      isGoogleAuthConfigured: true,
      isEmailOtpConfigured: true,
      emailFrom: 'Autofy <noreply@autofy.example>',
      isAiAnalysisConfigured: true,
      trustProxy: 1,
    });
    assert.deepEqual(gridFsProd.fatalErrors, []);

    const localProd = evaluateProductionReadiness({
      nodeEnv: 'production',
      isMongoConfigured: true,
      isTokenAuthConfigured: true,
      clientOrigins: ['chrome-extension://abcdefghijklmnop'],
      resumeStorageProvider: 'local',
      isR2Configured: false,
    });
    assert.ok(localProd.fatalErrors.some((msg) => /local/i.test(msg)));
  });

  it('keeps local development storage readable alongside GridFS and cleans up GridFS on account deletion', async () => {
    const tmpBase = await fsp.mkdtemp(path.join(os.tmpdir(), 'autofy-gridfs-compat-'));
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      const userId = '507f1f77bcf86cd799439011';
      const localBuf = Buffer.from('%PDF-1.4 local dev');
      const localSaved = await saveResumeFile(
        { userId, extension: 'pdf', buffer: localBuf },
        { baseDir: tmpBase, provider: 'local' }
      );
      const localStream = await openResumeReadStream(localSaved.storageKey, { baseDir: tmpBase });
      assert.deepEqual(await readStreamToBuffer(localStream), localBuf);
      await deleteResumeFile(localSaved.storageKey, { baseDir: tmpBase });

      const objId = new mongoose.Types.ObjectId(userId);
      const gfsKey = `gridfs:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`;
      const deletedKeys = [];
      const noopDelete = () => ({ deleteMany: async () => ({ deletedCount: 1 }) });
      const res = await deleteUserAccount(
        { userId: objId },
        {
          UserModel: {
            findById: () => ({ lean: async () => ({ _id: objId, email: 'test@example.com' }) }),
            deleteOne: async () => {},
          },
          ResumeModel: {
            findOne: () => ({ select: () => ({ lean: async () => ({ storedFileKey: gfsKey }) }) }),
            deleteMany: async () => {},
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
          deleteFile: async (key) => deletedKeys.push(key),
        }
      );
      assert.equal(res.deleted, true);
      assert.deepEqual(deletedKeys, [gfsKey]);
    } finally {
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
      await fsp.rm(tmpBase, { recursive: true, force: true });
    }
  });
});
