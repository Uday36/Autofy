import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { RESUME_MIME_TYPES } from '../../shared/constants.js';
import { parseStorageProvider } from '../src/config/env.js';
import {
  __resetEmailSendIdempotencyForTests,
  generateApplicationEmail,
  sendGmailEmail,
} from '../src/services/applicationEmailService.js';
import {
  openResumeReadStream,
  saveResumeFile,
} from '../src/services/storageService.js';

function makeFakeGridFsBucket() {
  const files = new Map();
  let nextId = 1;
  return {
    openUploadStream(filename, options = {}) {
      const chunks = [];
      const stream = new PassThrough();
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('end', () => {
        const id = `gfs_${nextId++}`;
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

function decodeRawGmailAttachment(rawBase64Url) {
  const mime = Buffer.from(rawBase64Url, 'base64url').toString('utf8');
  const match = /Content-Disposition:\s*attachment;[^\r\n]*\r\n\r\n([\s\S]*?)\r\n--autofy_/i.exec(mime);
  if (!match) return null;
  const cleanedB64 = match[1].replace(/\r?\n/g, '');
  return Buffer.from(cleanedB64, 'base64');
}

describe('Auto Email resume storage parity & attachment retrieval', () => {
  it('defaults development to gridfs when MongoDB is configured so local uploads match Render production', () => {
    assert.equal(
      parseStorageProvider('', { nodeEnv: 'development', isMongoConfigured: true, isR2Configured: false }),
      'gridfs'
    );
    assert.equal(
      parseStorageProvider('', { nodeEnv: 'production', isMongoConfigured: true, isR2Configured: false }),
      'gridfs'
    );
    assert.equal(
      parseStorageProvider('', { nodeEnv: 'test', isMongoConfigured: true, isR2Configured: false }),
      'local'
    );
    assert.equal(
      parseStorageProvider('', { nodeEnv: 'development', isMongoConfigured: false, isR2Configured: false }),
      'local'
    );
    assert.equal(
      parseStorageProvider('local', { nodeEnv: 'development', isMongoConfigured: true, isR2Configured: false }),
      'local'
    );
  });

  it('retrieves and attaches the actual uploaded PDF bytes end-to-end through GridFS and sendGmailEmail', async () => {
    __resetEmailSendIdempotencyForTests();
    const origReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const localRealPdf = path.resolve(
        import.meta.dirname,
        '../storage/resumes/6b36709cc69d37088eaacacd/8b61c446-e540-4e0e-8115-f58ca150389c.pdf'
      );
      const pdfBytes = fs.existsSync(localRealPdf)
        ? fs.readFileSync(localRealPdf)
        : Buffer.from('%PDF-1.4\nfallback test resume bytes');

      const userId = '6b36709cc69d37088eaacacd';
      const bucket = makeFakeGridFsBucket();

      // Upload via GridFS (same path used in dev & Render production)
      const { storageKey } = await saveResumeFile(
        { userId, extension: 'pdf', buffer: pdfBytes },
        { provider: 'gridfs', gridFsBucket: bucket }
      );
      assert.ok(storageKey.startsWith(`gridfs:${userId}/`));

      const ResumeModel = {
        findOne: (q) => ({
          select: () => ({
            lean: async () =>
              String(q.userId) === userId
                ? {
                    userId,
                    originalFileName: 'Utkarsh_Resume.pdf',
                    storedFileKey: storageKey,
                    mimeType: RESUME_MIME_TYPES.PDF,
                    fileSizeBytes: pdfBytes.length,
                    uploadedAt: new Date('2027-01-01T00:00:00Z'),
                    parsedData: { fullName: 'Utkarsh Sahu', skills: ['Node.js', 'MongoDB'] },
                    rawText: 'Utkarsh Sahu Node.js MongoDB',
                  }
                : null,
          }),
        }),
      };

      const ProfileModel = {
        findOne: () => ({
          lean: async () => ({
            personal: { fullName: 'Utkarsh Sahu', email: 'usahu4996@gmail.com' },
            skills: { technical: ['Node.js', 'MongoDB'] },
          }),
        }),
      };

      const gen = await generateApplicationEmail(
        {
          userId,
          recipientEmail: 'hr@example.com',
          jobTitle: 'Backend Engineer',
          companyName: 'Acme Corp',
          jobDescription: 'Hiring a Backend Engineer with Node.js and MongoDB.',
        },
        {
          config: { isProduction: true, resumeStorageDir: os.tmpdir(), r2: {} },
          ProfileModel,
          ResumeModel,
          aiRunner: async () => ({
            subject: 'Application for Backend Engineer',
            body: 'Hello team,\n\nI have attached my resume.\n\nBest,\nUtkarsh Sahu',
            evidenceSources: ['resume'],
            warnings: [],
          }),
        }
      );
      assert.equal(gen.resume.available, true);
      assert.equal(gen.resume.fileName, 'Utkarsh_Resume.pdf');

      let capturedRaw = null;
      const sendRes = await sendGmailEmail(
        {
          userId,
          recipientEmail: 'hr@example.com',
          subject: gen.subject,
          body: gen.body,
          gmailAccessToken: 'test-token',
          attachResume: true,
          idempotencyKey: 'idem_gfs_real_pdf_1',
        },
        {
          config: { isProduction: true, resumeStorageDir: os.tmpdir(), r2: {} },
          ResumeModel,
          SendRecordModel: null,
          openStream: (key, opts) => openResumeReadStream(key, { ...opts, gridFsBucket: bucket }),
          fetchImpl: async (_url, init) => {
            const parsed = JSON.parse(init.body);
            capturedRaw = parsed.raw;
            return { ok: true, status: 200, json: async () => ({ id: 'msg_123', threadId: 'thr_123' }) };
          },
        }
      );

      assert.equal(sendRes.sent, true);
      assert.equal(sendRes.attachedResume, true);
      assert.equal(sendRes.fileName, 'Utkarsh_Resume.pdf');
      const attachedBytes = decodeRawGmailAttachment(capturedRaw);
      assert.ok(attachedBytes, 'Expected multipart MIME attachment in Gmail request');
      assert.deepEqual(attachedBytes, pdfBytes, 'Attached PDF bytes must match uploaded resume byte-for-byte');
    } finally {
      if (origReady) {
        Object.defineProperty(mongoose.connection, 'readyState', origReady);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  it('flags legacy local-only storedFileKey in production with an actionable message and rejects empty/cross-user reads', async () => {
    __resetEmailSendIdempotencyForTests();
    const origReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    const emptyDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'autofy-empty-prod-'));

    try {
      const userId = '6b36709cc69d37088eaacacd';
      const otherUserId = '507f1f77bcf86cd799439022';
      const localOnlyKey = `${userId}/8b61c446-e540-4e0e-8115-f58ca150389c.pdf`;

      await assert.rejects(
        () =>
          openResumeReadStream(localOnlyKey, {
            baseDir: emptyDir,
            config: { isProduction: true },
          }),
        (err) =>
          err?.statusCode === 404 &&
          err?.code === 'RESUME_FILE_MISSING' &&
          err?.details?.reason === 'LOCAL_KEY_UNAVAILABLE_IN_PRODUCTION' &&
          /local disk storage/i.test(err.message)
      );

      const gen = await generateApplicationEmail(
        {
          userId,
          recipientEmail: 'hr@example.com',
          jobTitle: 'Backend Engineer',
          companyName: 'Acme',
        },
        {
          config: { isProduction: true, resumeStorageDir: emptyDir, r2: {} },
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                personal: { fullName: 'Utkarsh Sahu', email: 'usahu4996@gmail.com' },
                skills: { technical: ['Node.js'] },
              }),
            }),
          },
          ResumeModel: {
            findOne: () => ({
              select: () => ({
                lean: async () => ({
                  storedFileKey: localOnlyKey,
                  originalFileName: 'resume.pdf',
                  rawText: 'Utkarsh Sahu Node.js',
                  parsedData: { fullName: 'Utkarsh Sahu', skills: ['Node.js'] },
                }),
              }),
            }),
          },
          aiRunner: async () => ({ subject: 'Hi', body: 'Hello', evidenceSources: [], warnings: [] }),
        }
      );
      assert.equal(gen.resume.available, false);
      assert.ok(gen.warnings.some((w) => /local disk storage/i.test(w)));

      // Cross-user ownership guard
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId,
              recipientEmail: 'hr@example.com',
              subject: 'Hi',
              body: 'Hello',
              gmailAccessToken: 'tok',
              attachResume: true,
              idempotencyKey: 'idem_cross_user',
            },
            {
              config: { isProduction: false, resumeStorageDir: emptyDir, r2: {} },
              SendRecordModel: null,
              ResumeModel: {
                findOne: () => ({
                  select: () => ({
                    lean: async () => ({
                      storedFileKey: `gridfs:${otherUserId}/123e4567-e89b-12d3-a456-426614174000.pdf`,
                      originalFileName: 'other.pdf',
                      mimeType: RESUME_MIME_TYPES.PDF,
                    }),
                  }),
                }),
              },
              openStream: async () => Readable.from([Buffer.from('%PDF-1.4 nope')]),
            }
          ),
        (err) => err?.statusCode === 403 && err?.code === 'RESUME_ACCESS_DENIED'
      );

      // Empty 0-byte attachment stream guard
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId,
              recipientEmail: 'hr@example.com',
              subject: 'Hi',
              body: 'Hello',
              gmailAccessToken: 'tok',
              attachResume: true,
              idempotencyKey: 'idem_empty_buf',
            },
            {
              config: { isProduction: false, resumeStorageDir: emptyDir, r2: {} },
              SendRecordModel: null,
              ResumeModel: {
                findOne: () => ({
                  select: () => ({
                    lean: async () => ({
                      storedFileKey: `gridfs:${userId}/123e4567-e89b-12d3-a456-426614174000.pdf`,
                      originalFileName: 'empty.pdf',
                      mimeType: RESUME_MIME_TYPES.PDF,
                    }),
                  }),
                }),
              },
              openStream: async () => Readable.from([]),
            }
          ),
        (err) => err?.statusCode === 404 && err?.code === 'RESUME_FILE_MISSING'
      );
    } finally {
      if (origReady) {
        Object.defineProperty(mongoose.connection, 'readyState', origReady);
      } else {
        delete mongoose.connection.readyState;
      }
      await fsp.rm(emptyDir, { recursive: true, force: true });
    }
  });
});
