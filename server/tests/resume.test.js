import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { createApp } = await import('../src/app.js');
const {
  extractTextFromResumeBuffer,
  sanitizeDisplayFileName,
  validateResumeUpload,
} = await import('../src/services/documentExtractorService.js');
const { parseResumeText } = await import('../src/services/resumeParserService.js');
const {
  deleteCurrentResume,
  getCurrentParsedResume,
  getCurrentResume,
  getCurrentResumeDownload,
  uploadOrReplaceResume,
} = await import('../src/services/resumeService.js');
const {
  deleteResumeFile,
  openResumeReadStream,
  resolveSafeStoragePath,
  saveResumeFile,
} = await import('../src/services/storageService.js');

function createFakeQuery(result) {
  return {
    select() {
      return this;
    },
    lean() {
      return Promise.resolve(result ? { ...result } : null);
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
}

function createInMemoryResumeModel() {
  const store = [];
  return {
    store,
    findOne(filter) {
      const match = store.find((item) => String(item.userId) === String(filter.userId)) || null;
      return createFakeQuery(match);
    },
    async findOneAndUpdate(filter, update) {
      let doc = store.find((item) => String(item.userId) === String(filter.userId)) || null;
      const now = new Date();
      if (!doc) {
        doc = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...update.$set,
        };
        store.push(doc);
      } else {
        Object.assign(doc, update.$set, { updatedAt: now });
      }
      return { ...doc };
    },
    findOneAndDelete(filter) {
      const idx = store.findIndex((item) => String(item.userId) === String(filter.userId));
      const removed = idx >= 0 ? store.splice(idx, 1)[0] : null;
      return createFakeQuery(removed);
    },
  };
}

describe('Resume file validation & sanitization', () => {
  it('accepts valid PDF and DOCX signatures and rejects invalid/spoofed/oversized files', () => {
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n');
    const pdfMeta = validateResumeUpload({
      originalName: '../../evil/path/my resume.pdf',
      mimeType: 'application/pdf',
      buffer: validPdf,
      maxBytes: 1024 * 1024,
    });
    assert.equal(pdfMeta.fileExtension, 'pdf');
    assert.equal(pdfMeta.originalFileName, 'my resume.pdf');

    const validDocx = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.from('placeholder-zip-body'),
    ]);
    const docxMeta = validateResumeUpload({
      originalName: 'candidate.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: validDocx,
      maxBytes: 1024 * 1024,
    });
    assert.equal(docxMeta.fileExtension, 'docx');

    // Spoofed PDF (plain text disguised as .pdf)
    assert.throws(
      () =>
        validateResumeUpload({
          originalName: 'fake.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('not really a pdf'),
        }),
      { statusCode: 400, code: 'INVALID_FILE_SIGNATURE' }
    );

    // Unsupported extension
    assert.throws(
      () =>
        validateResumeUpload({
          originalName: 'malware.exe',
          mimeType: 'application/octet-stream',
          buffer: Buffer.from('MZ'),
        }),
      { statusCode: 400, code: 'INVALID_FILE_TYPE' }
    );

    // MIME mismatch
    assert.throws(
      () =>
        validateResumeUpload({
          originalName: 'resume.pdf',
          mimeType: 'text/plain',
          buffer: validPdf,
        }),
      { statusCode: 400, code: 'MIME_TYPE_MISMATCH' }
    );

    // Empty file
    assert.throws(
      () =>
        validateResumeUpload({
          originalName: 'empty.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.alloc(0),
        }),
      { statusCode: 400, code: 'EMPTY_FILE' }
    );

    // Oversized file
    assert.throws(
      () =>
        validateResumeUpload({
          originalName: 'big.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.concat([validPdf, Buffer.alloc(2048)]),
          maxBytes: 1024,
        }),
      { statusCode: 413, code: 'FILE_TOO_LARGE' }
    );

    // Header-safe filename sanitization
    const sanitized = sanitizeDisplayFileName('..\\..\\bad\r\n"name":?.pdf');
    assert.equal(sanitized.includes('..'), false);
    assert.equal(sanitized.includes('\n'), false);
    assert.equal(sanitized.includes('"'), false);
  });

  it('preserves the original PDF Buffer bytes after pdfjs-dist extraction', async () => {
    const streamBody = 'BT /F1 12 Tf 20 100 Td (Jane Doe jane@example.com) Tj ET';
    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${Buffer.byteLength(streamBody, 'utf8')} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf, 'utf8'));
      pdf += obj;
    }
    const xrefOffset = Buffer.byteLength(pdf, 'utf8');
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i += 1) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    const pdfBuffer = Buffer.from(pdf, 'utf8');
    const snapshot = Buffer.from(pdfBuffer);
    const extracted = await extractTextFromResumeBuffer({
      buffer: pdfBuffer,
      fileExtension: 'pdf',
    });

    assert.match(extracted, /Jane Doe/);
    assert.equal(pdfBuffer.length, snapshot.length);
    assert.equal(pdfBuffer.equals(snapshot), true);
  });
});

describe('Private resume storage service', () => {
  it('blocks path traversal and safely saves, streams, and deletes files', async () => {
    const tempBase = await fsp.mkdtemp(path.join(os.tmpdir(), 'autofy-resume-test-'));
    const userId = new mongoose.Types.ObjectId().toString();

    try {
      assert.throws(() => resolveSafeStoragePath('../secret.txt', tempBase), {
        code: 'INVALID_STORAGE_KEY',
      });
      assert.throws(() => resolveSafeStoragePath('a/../../secret.txt', tempBase), {
        code: 'INVALID_STORAGE_KEY',
      });
      assert.throws(() => resolveSafeStoragePath('/etc/passwd', tempBase), {
        code: 'INVALID_STORAGE_KEY',
      });
      assert.throws(() => resolveSafeStoragePath('bad\0key.pdf', tempBase), {
        code: 'INVALID_STORAGE_KEY',
      });

      const content = Buffer.from('%PDF-1.4\nhello world');
      const { storageKey } = await saveResumeFile(
        { userId, extension: 'pdf', buffer: content },
        { baseDir: tempBase, provider: 'local' }
      );
      assert.equal(storageKey.startsWith(`${userId}/`), true);

      const stream = await openResumeReadStream(storageKey, { baseDir: tempBase });
      const chunks = [];
      for await (const chunk of stream) {
        chunks.push(chunk);
      }
      assert.equal(Buffer.concat(chunks).toString(), content.toString());

      await deleteResumeFile(storageKey, { baseDir: tempBase });
      await assert.rejects(() => openResumeReadStream(storageKey, { baseDir: tempBase }), {
        statusCode: 404,
        code: 'RESUME_FILE_MISSING',
      });
    } finally {
      await fsp.rm(tempBase, { recursive: true, force: true });
    }
  });
});

describe('Deterministic resume parser', () => {
  it('extracts structured fields without inventing missing data', () => {
    const sample = `
Jane Doe
Bengaluru, India | jane.doe@example.com | +91 9876543210
https://linkedin.com/in/janedoe | https://github.com/janedoe | https://janedoe.dev

Summary
Full-stack software engineer focused on reliable web applications.

Skills
Languages: JavaScript, Python, SQL
Frameworks: React, Node.js, Express

Experience
- Software Engineer Intern at Acme Corp (2024) — Built REST APIs with Express.

Education
- B.Tech Computer Science, Example University (2021 - 2025)

Projects
- Autofy Resume Parser — Extracted structured fields from PDF and DOCX resumes.

Certifications
- AWS Cloud Practitioner

Achievements
- Winner, Example Hackathon 2024

Languages
English, Hindi
`.trim();

    const { parsedData, missingFields } = parseResumeText(sample);
    assert.equal(parsedData.fullName, 'Jane Doe');
    assert.equal(parsedData.email, 'jane.doe@example.com');
    assert.equal(parsedData.location, 'Bengaluru, India');
    assert.equal(parsedData.links.linkedin, 'https://linkedin.com/in/janedoe');
    assert.equal(parsedData.links.github, 'https://github.com/janedoe');
    assert.equal(parsedData.links.portfolio, 'https://janedoe.dev');
    assert.match(parsedData.summary, /Full-stack software engineer/);
    assert.equal(parsedData.skills.includes('JavaScript'), true);
    assert.equal(parsedData.skills.includes('React'), true);
    assert.equal(parsedData.experience.length, 1);
    assert.equal(parsedData.education.length, 1);
    assert.equal(parsedData.projects.length, 1);
    assert.equal(parsedData.certifications.length, 1);
    assert.equal(parsedData.achievements.length, 1);
    assert.deepEqual(parsedData.languages, ['English', 'Hindi']);
    assert.deepEqual(missingFields, []);
  });

  it('handles sparse resumes gracefully and lists missing fields truthfully', () => {
    const { parsedData, missingFields } = parseResumeText('Contact: minimal@example.com\nNode.js');
    assert.equal(parsedData.email, 'minimal@example.com');
    assert.equal(parsedData.fullName, '');
    assert.equal(parsedData.phone, '');
    assert.deepEqual(parsedData.experience, []);
    assert.equal(missingFields.includes('fullName'), true);
    assert.equal(missingFields.includes('phone'), true);
    assert.equal(missingFields.includes('experience'), true);
  });
});

describe('Resume service lifecycle & ownership enforcement', () => {
  it('uploads, safely replaces, isolates per user, and deletes resumes', async () => {
    const tempBase = await fsp.mkdtemp(path.join(os.tmpdir(), 'autofy-resume-svc-'));
    const userA = new mongoose.Types.ObjectId().toString();
    const userB = new mongoose.Types.ObjectId().toString();
    const ResumeModel = createInMemoryResumeModel();
    const config = {
      resumeStorageDir: tempBase,
      resumeMaxFileSizeBytes: 5 * 1024 * 1024,
    };

    const originalReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });

    try {
      const pdfFile = (label) => ({
        originalname: `${label}.pdf`,
        mimetype: 'application/pdf',
        buffer: Buffer.from(`%PDF-1.4\n${label}`),
      });

      const first = await uploadOrReplaceResume(
        { userId: userA, file: pdfFile('first') },
        {
          config,
          ResumeModel,
          extractText: async () => 'Alex Smith\nalex@example.com\nSkills\nJavaScript, React',
        }
      );
      assert.equal(first.replaced, false);
      assert.equal('storedFileKey' in first.resume, false);
      assert.equal('rawText' in first.resume, false);
      assert.equal('sha256' in first.resume, false);

      // User B cannot see, parse, download, or delete User A's resume.
      const userBResume = await getCurrentResume({ userId: userB }, { ResumeModel });
      assert.equal(userBResume.resume, null);
      await assert.rejects(() => getCurrentParsedResume({ userId: userB }, { ResumeModel }), {
        statusCode: 404,
      });
      await assert.rejects(
        () => getCurrentResumeDownload({ userId: userB }, { config, ResumeModel }),
        { statusCode: 404 }
      );
      await assert.rejects(
        () => deleteCurrentResume({ userId: userB }, { config, ResumeModel }),
        { statusCode: 404 }
      );

      // Failing replacement leaves User A's existing resume intact.
      const originalKey = ResumeModel.store[0].storedFileKey;
      await assert.rejects(
        () =>
          uploadOrReplaceResume(
            {
              userId: userA,
              file: {
                originalname: 'corrupt.pdf',
                mimetype: 'application/pdf',
                buffer: Buffer.from('not-a-pdf'),
              },
            },
            { config, ResumeModel }
          ),
        { code: 'INVALID_FILE_SIGNATURE' }
      );
      assert.equal(ResumeModel.store[0].storedFileKey, originalKey);

      // Valid replacement removes old file and updates record cleanly.
      const replaced = await uploadOrReplaceResume(
        { userId: userA, file: pdfFile('second') },
        {
          config,
          ResumeModel,
          extractText: async () => 'Alex Smith\nalex@example.com\nSkills\nNode.js, MongoDB',
        }
      );
      assert.equal(replaced.replaced, true);
      assert.equal(replaced.resume.originalFileName, 'second.pdf');
      assert.notEqual(ResumeModel.store[0].storedFileKey, originalKey);
      await assert.rejects(() => openResumeReadStream(originalKey, { baseDir: tempBase }), {
        code: 'RESUME_FILE_MISSING',
      });

      // Delete removes record and private file.
      const newKey = ResumeModel.store[0].storedFileKey;
      const deleted = await deleteCurrentResume({ userId: userA }, { config, ResumeModel });
      assert.equal(deleted.ok, true);
      assert.equal(ResumeModel.store.length, 0);
      await assert.rejects(() => openResumeReadStream(newKey, { baseDir: tempBase }), {
        code: 'RESUME_FILE_MISSING',
      });
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: originalReadyState,
        configurable: true,
      });
      await fsp.rm(tempBase, { recursive: true, force: true });
    }
  });
});

describe('Resume API route authorization', () => {
  it('rejects unauthenticated access to every resume endpoint', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });
    const { port } = server.address();
    const base = `http://localhost:${port}`;

    try {
      const checks = [
        fetch(`${base}/api/resumes/upload`, { method: 'POST' }),
        fetch(`${base}/api/resumes/current`),
        fetch(`${base}/api/resumes/current/parsed`),
        fetch(`${base}/api/resumes/current/download`),
        fetch(`${base}/api/resumes/current`, { method: 'DELETE' }),
      ];
      const responses = await Promise.all(checks);
      for (const res of responses) {
        assert.equal(res.status, 401);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('recognizes extended resume section headings without inventing data', () => {
    const sample = [
      'Jane Doe',
      'jane@example.com',
      '',
      'Work Summary',
      'Backend developer focused on APIs.',
      '',
      'Technical Expertise',
      'Node.js, Express, MongoDB',
      '',
      'Educational Background',
      'B.Tech Computer Science, State University',
      '',
      'Projects & Internships',
      '- Autofy Chrome Extension',
    ].join('\n');

    const { parsedData } = parseResumeText(sample);
    assert.match(parsedData.summary, /Backend developer/i);
    assert.deepEqual(parsedData.skills, ['Node.js', 'Express', 'MongoDB']);
    assert.equal(parsedData.education.length, 1);
    assert.equal(parsedData.projects.length, 1);
  });
});
