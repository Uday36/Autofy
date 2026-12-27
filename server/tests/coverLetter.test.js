import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { createApp } = await import('../src/app.js');
const { CoverLetter } = await import('../src/models/CoverLetter.js');
const { Session } = await import('../src/models/Session.js');
const { User } = await import('../src/models/User.js');
const { runGeminiCoverLetterGeneration } = await import('../src/services/aiProviderService.js');
const { guardCoverLetter } = await import('../src/services/coverLetterGuardService.js');
const {
  deleteCoverLetterById,
  generateCoverLetter,
  getCoverLetterById,
  getCoverLetterPdfDownload,
  listCoverLetters,
  regenerateCoverLetter,
  updateCoverLetter,
} = await import('../src/services/coverLetterService.js');
const { generateCoverLetterPdf } = await import('../src/services/pdfGeneratorService.js');
const { buildBaselineResumeData } = await import('../src/services/resumeOptimizationGuardService.js');
const { signAccessToken } = await import('../src/services/tokenService.js');
const {
  generateCoverLetterSchema,
  updateCoverLetterSchema,
} = await import('../src/validators/coverLetterValidators.js');

function cloneDoc(value) {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (value instanceof mongoose.Types.ObjectId) {
    return new mongoose.Types.ObjectId(value);
  }
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (Array.isArray(value)) {
    return value.map(cloneDoc);
  }
  const out = {};
  for (const [key, entry] of Object.entries(value)) {
    out[key] = cloneDoc(entry);
  }
  return out;
}

function createFakeQuery(result) {
  return {
    sort() {
      return this;
    },
    limit(n) {
      this._limit = n;
      return this;
    },
    lean() {
      const value = Array.isArray(result) && this._limit ? result.slice(0, this._limit) : result;
      return Promise.resolve(value ? cloneDoc(value) : value);
    },
    then(resolve, reject) {
      return Promise.resolve(result ? cloneDoc(result) : result).then(resolve, reject);
    },
  };
}

function createInMemoryCoverLetterModel() {
  const store = [];
  return {
    store,
    async create(data) {
      const now = new Date();
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: now,
        updatedAt: now,
        ...cloneDoc(data),
      };
      store.push(doc);
      return cloneDoc(doc);
    },
    find(filter) {
      const items = store
        .filter((d) => {
          if (String(d.userId) !== String(filter.userId)) return false;
          if (filter.jobAnalysisId && String(d.jobAnalysisId) !== String(filter.jobAnalysisId)) {
            return false;
          }
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      return createFakeQuery(items);
    },
    findOne(filter) {
      const found =
        store.find(
          (d) =>
            String(d._id) === String(filter._id) &&
            String(d.userId) === String(filter.userId)
        ) || null;
      return createFakeQuery(found);
    },
    findOneAndUpdate(filter, update) {
      const doc =
        store.find(
          (d) =>
            String(d._id) === String(filter._id) &&
            String(d.userId) === String(filter.userId)
        ) || null;
      if (!doc) return createFakeQuery(null);
      Object.assign(doc, cloneDoc(update.$set), { updatedAt: new Date() });
      return createFakeQuery(doc);
    },
    findOneAndDelete(filter) {
      const idx = store.findIndex(
        (d) =>
          String(d._id) === String(filter._id) &&
          String(d.userId) === String(filter.userId)
      );
      if (idx === -1) return createFakeQuery(null);
      const [removed] = store.splice(idx, 1);
      return createFakeQuery(removed);
    },
  };
}

const SAMPLE_PROFILE = {
  personal: {
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    phone: '+91 9876543210',
    location: 'Bengaluru, India',
  },
  links: {
    linkedin: 'https://linkedin.com/in/janedoe',
    github: 'https://github.com/janedoe',
    portfolio: '',
  },
  summary: 'Backend engineer building Express REST APIs with Node.js and MongoDB.',
  skills: {
    technical: ['REST APIs'],
    programming: ['JavaScript'],
    frameworks: ['Node.js', 'Express'],
    tools: ['Git'],
    databases: ['MongoDB'],
  },
  experience: [
    {
      company: 'Beta Corp',
      jobTitle: 'Backend Engineer',
      location: 'Remote',
      startDate: 'Jan 2023',
      endDate: '',
      current: true,
      responsibilities: ['Built Express REST APIs backed by MongoDB.'],
    },
  ],
  internships: [],
  projects: [],
  education: [],
  certifications: [],
  achievements: [],
};

describe('Phase 11 cover letter grounding guard', () => {
  it('blocks invented recruiter names and flags unverified metrics and missing-skill claims', () => {
    const baseline = buildBaselineResumeData(SAMPLE_PROFILE, null);
    const guarded = guardCoverLetter({
      aiOutput: {
        subject: 'Application for Backend Engineer',
        salutation: 'Dear John Smith,',
        paragraphs: [
          'I improved throughput by 45% using Kubernetes in production.',
          'At Beta Corp, I built Express REST APIs backed by MongoDB.',
          'I am eager to learn GraphQL while contributing to your team.',
        ],
        signOff: 'Sincerely,',
      },
      baseline,
      profile: SAMPLE_PROFILE,
      jobAnalysis: {
        jobInfo: { jobTitle: 'Backend Engineer', companyName: 'Acme Corp' },
        matching: {
          missingSkills: [
            { skill: 'Kubernetes', priority: 'mandatory' },
            { skill: 'GraphQL', priority: 'preferred' },
          ],
        },
      },
    });

    assert.equal(guarded.letterContent.contact.fullName, 'Jane Doe');
    assert.equal(guarded.letterContent.signatureName, 'Jane Doe');
    assert.equal(guarded.letterContent.recipientLine, 'Hiring Team, Acme Corp');
    assert.equal(guarded.letterContent.salutation, 'Dear Hiring Team,');
    assert.ok(guarded.warnings.some((w) => w.includes('45%')));
    assert.ok(guarded.warnings.some((w) => w.includes('Kubernetes')));
    // Honest learning qualifier for GraphQL should NOT trigger a warning.
    assert.equal(guarded.warnings.some((w) => w.includes('GraphQL')), false);
    assert.ok(guarded.missingInformation.some((m) => m.includes('Kubernetes')));
  });
});

describe('Phase 11 ATS-friendly cover letter PDF generator', () => {
  it('creates a valid selectable-text PDF 1.4 parseable by pdfjs-dist', async () => {
    const baseline = buildBaselineResumeData(SAMPLE_PROFILE, null);
    const pdf = generateCoverLetterPdf({
      title: 'Backend Engineer - Acme Corp Cover Letter',
      letterContent: {
        contact: baseline.contact,
        dateLine: 'December 26, 2026',
        recipientLine: 'Hiring Team, Acme Corp',
        subject: 'Application for Backend Engineer',
        salutation: 'Dear Hiring Team,',
        paragraphs: [
          'I am writing to apply for the Backend Engineer role at Acme Corp.',
          'At Beta Corp, I built Express REST APIs backed by MongoDB and Node.js.',
        ],
        signOff: 'Sincerely,',
        signatureName: 'Jane Doe',
      },
    });

    assert.equal(pdf.mimeType, 'application/pdf');
    assert.equal(pdf.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(pdf.buffer.toString('latin1').includes('%%EOF'));

    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = pdfjsLib.getDocument({
      data: Uint8Array.from(pdf.buffer),
      isEvalSupported: false,
      verbosity: 0,
    });
    const doc = await loadingTask.promise;
    let text = '';
    for (let p = 1; p <= doc.numPages; p += 1) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      text += content.items.map((item) => item.str).join(' ');
    }
    await doc.destroy();

    assert.match(text, /Jane Doe/);
    assert.match(text, /Hiring Team, Acme Corp/);
    assert.match(text, /Beta Corp/);
  });
});

describe('Phase 11 AI provider error handling', () => {
  it('handles missing key (503), timeout (504), rate limit (429), and malformed JSON (502)', async () => {
    const baseline = buildBaselineResumeData(SAMPLE_PROFILE, null);
    await assert.rejects(
      () => runGeminiCoverLetterGeneration({ baseline, jobAnalysis: {} }, { apiKey: '' }),
      (err) => err.statusCode === 503 && err.code === 'AI_NOT_CONFIGURED'
    );
    await assert.rejects(
      () =>
        runGeminiCoverLetterGeneration(
          { baseline, jobAnalysis: {} },
          {
            apiKey: 'fake-key',
            timeoutMs: 25,
            fetchImpl: (_url, opts) =>
              new Promise((_resolve, reject) => {
                opts.signal.addEventListener('abort', () => {
                  const err = new Error('aborted');
                  err.name = 'AbortError';
                  reject(err);
                });
              }),
          }
        ),
      (err) => err.statusCode === 504 && err.code === 'AI_TIMEOUT'
    );
    await assert.rejects(
      () =>
        runGeminiCoverLetterGeneration(
          { baseline, jobAnalysis: {} },
          { apiKey: 'fake-key', fetchImpl: async () => ({ ok: false, status: 429 }) }
        ),
      (err) => err.statusCode === 429 && err.code === 'AI_RATE_LIMITED'
    );
    await assert.rejects(
      () =>
        runGeminiCoverLetterGeneration(
          { baseline, jobAnalysis: {} },
          {
            apiKey: 'fake-key',
            fetchImpl: async () => ({
              ok: true,
              json: async () => ({ candidates: [{ content: { parts: [{ text: '{bad' }] } }] }),
            }),
          }
        ),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });
});

describe('Phase 11 validation, ownership isolation, regenerate & HTTP endpoints', () => {
  it('validates payloads and rejects injected userId or empty paragraphs', () => {
    const validId = new mongoose.Types.ObjectId().toString();
    assert.equal(generateCoverLetterSchema.safeParse({ jobAnalysisId: 'bad' }).success, false);
    assert.equal(
      generateCoverLetterSchema.safeParse({ jobAnalysisId: validId, userId: validId }).success,
      false
    );
    assert.equal(
      generateCoverLetterSchema.safeParse({ jobAnalysisId: validId, tone: 'concise' }).success,
      true
    );
    assert.equal(updateCoverLetterSchema.safeParse({}).success, false);
    assert.equal(
      updateCoverLetterSchema.safeParse({
        letterContent: {
          contact: { fullName: 'Jane', email: '', phone: '', location: '' },
          paragraphs: [],
        },
      }).success,
      false
    );
  });

  it('isolates cover letters strictly per user across jobAnalysis, optimizedResume, regenerate, and PDF', async () => {
    const prevReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const userA = new mongoose.Types.ObjectId();
      const userB = new mongoose.Types.ObjectId();
      const analysisId = new mongoose.Types.ObjectId();
      const optId = new mongoose.Types.ObjectId();

      const analysisDoc = {
        _id: analysisId,
        userId: userA,
        jobInfo: { jobTitle: 'Backend Engineer', companyName: 'Acme Corp', location: 'Remote' },
        matching: { matchingSkills: [{ skill: 'Node.js', priority: 'mandatory', matchLevel: 'confirmed' }], missingSkills: [] },
        securityFlags: [],
      };
      const optDoc = {
        _id: optId,
        userId: userA,
        title: 'Acme Optimized',
        resumeContent: buildBaselineResumeData(SAMPLE_PROFILE, null),
      };
      const profileDoc = {
        _id: new mongoose.Types.ObjectId(),
        userId: userA,
        ...cloneDoc(SAMPLE_PROFILE),
        updatedAt: new Date(),
      };
      const resumeDoc = {
        _id: new mongoose.Types.ObjectId(),
        userId: userA,
        originalFileName: 'jane_original.pdf',
        parsedData: { skills: ['Node.js'] },
      };

      const profileBefore = JSON.stringify(profileDoc);
      const resumeBefore = JSON.stringify(resumeDoc);

      const AnalysisModel = {
        findOne: (filter) =>
          createFakeQuery(
            String(filter._id) === String(analysisId) && String(filter.userId) === String(userA)
              ? analysisDoc
              : null
          ),
      };
      const OptimizedModel = {
        findOne: (filter) =>
          createFakeQuery(
            String(filter._id) === String(optId) && String(filter.userId) === String(userA)
              ? optDoc
              : null
          ),
      };
      const ProfileModel = { findOne: () => createFakeQuery(profileDoc) };
      const ResumeModel = { findOne: () => createFakeQuery(resumeDoc) };
      const CoverLetterModel = createInMemoryCoverLetterModel();

      // User B cannot generate using User A's analysis.
      await assert.rejects(
        () =>
          generateCoverLetter(
            { userId: userB, jobAnalysisId: String(analysisId) },
            { AnalysisModel, OptimizedModel, ProfileModel, ResumeModel, CoverLetterModel, aiGenerator: async () => ({}) }
          ),
        (err) => err.statusCode === 404
      );

      // User A generates successfully using both JobAnalysis & OptimizedResume.
      const created = await generateCoverLetter(
        {
          userId: userA,
          jobAnalysisId: String(analysisId),
          optimizedResumeId: String(optId),
          tone: 'professional',
        },
        {
          AnalysisModel,
          OptimizedModel,
          ProfileModel,
          ResumeModel,
          CoverLetterModel,
          aiGenerator: async () => ({
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            coverLetter: {
              subject: 'Application for Backend Engineer',
              salutation: 'Dear Hiring Team,',
              paragraphs: ['I am excited to apply for Backend Engineer at Acme Corp.'],
              signOff: 'Sincerely,',
            },
          }),
        }
      );

      assert.equal(JSON.stringify(profileDoc), profileBefore);
      assert.equal(JSON.stringify(resumeDoc), resumeBefore);
      assert.equal(created.coverLetter.sourceMeta.hasOptimizedResume, true);

      const id = created.coverLetter.id;
      assert.equal((await listCoverLetters({ userId: userA }, { CoverLetterModel })).items.length, 1);
      assert.equal((await listCoverLetters({ userId: userB }, { CoverLetterModel })).items.length, 0);

      await assert.rejects(
        () => getCoverLetterById({ userId: userB, coverLetterId: id }, { CoverLetterModel }),
        (err) => err.statusCode === 404
      );
      await assert.rejects(
        () => updateCoverLetter({ userId: userB, coverLetterId: id, patch: { title: 'X' } }, { CoverLetterModel }),
        (err) => err.statusCode === 404
      );
      await assert.rejects(
        () => getCoverLetterPdfDownload({ userId: userB, coverLetterId: id }, { CoverLetterModel }),
        (err) => err.statusCode === 404
      );
      await assert.rejects(
        () => deleteCoverLetterById({ userId: userB, coverLetterId: id }, { CoverLetterModel }),
        (err) => err.statusCode === 404
      );

      // Regenerate with concise tone.
      const regenerated = await regenerateCoverLetter(
        { userId: userA, coverLetterId: id, tone: 'concise' },
        {
          AnalysisModel,
          OptimizedModel,
          ProfileModel,
          ResumeModel,
          CoverLetterModel,
          aiGenerator: async ({ tone }) => ({
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            coverLetter: {
              subject: 'Backend Engineer Application',
              salutation: 'Dear Hiring Team,',
              paragraphs: [`Concise (${tone}) pitch grounded in Node.js and Express.`],
              signOff: 'Best regards,',
            },
          }),
        }
      );
      assert.equal(regenerated.coverLetter.tone, 'concise');
      assert.match(regenerated.coverLetter.letterContent.paragraphs[0], /Concise/);

      const updated = await updateCoverLetter(
        { userId: userA, coverLetterId: id, patch: { title: 'Acme Final Cover Letter' } },
        { CoverLetterModel }
      );
      assert.equal(updated.coverLetter.title, 'Acme Final Cover Letter');

      const pdf = await getCoverLetterPdfDownload({ userId: userA, coverLetterId: id }, { CoverLetterModel });
      assert.equal(pdf.mimeType, 'application/pdf');

      const deleted = await deleteCoverLetterById({ userId: userA, coverLetterId: id }, { CoverLetterModel });
      assert.equal(deleted.deleted, true);
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevReadyState,
        configurable: true,
      });
    }
  });

  it('requires authentication and serves safe PDF download headers on HTTP endpoints', async () => {
    const app = createApp();
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const unauth = await fetch(`${baseUrl}/api/cover-letters`);
      assert.equal(unauth.status, 401);

      const userId = new mongoose.Types.ObjectId();
      const sessionId = new mongoose.Types.ObjectId();
      const origSessionFind = Session.findOne;
      const origUserFind = User.findById;
      const origFindOne = CoverLetter.findOne;
      const origReadyState = mongoose.connection.readyState;

      Session.findOne = () =>
        createFakeQuery({
          _id: sessionId,
          userId,
          revokedAt: null,
          expiresAt: new Date(Date.now() + 60_000),
        });
      User.findById = () =>
        createFakeQuery({
          _id: userId,
          email: 'user@example.com',
          status: 'active',
          providers: ['email'],
        });
      const fakeId = new mongoose.Types.ObjectId();
      CoverLetter.findOne = () =>
        createFakeQuery({
          _id: fakeId,
          userId,
          title: 'Acme Cover Letter',
          letterContent: {
            contact: buildBaselineResumeData(SAMPLE_PROFILE, null).contact,
            dateLine: 'December 26, 2026',
            recipientLine: 'Hiring Team, Acme Corp',
            subject: 'Backend Engineer',
            salutation: 'Dear Hiring Team,',
            paragraphs: ['Applying for Backend Engineer.'],
            signOff: 'Sincerely,',
            signatureName: 'Jane Doe',
          },
        });
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

      try {
        const { accessToken } = signAccessToken({
          userId: String(userId),
          sessionId: String(sessionId),
        });

        const badId = await fetch(`${baseUrl}/api/cover-letters/not-valid`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        assert.equal(badId.status, 400);

        const download = await fetch(`${baseUrl}/api/cover-letters/${fakeId}/download`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        assert.equal(download.status, 200);
        assert.equal(download.headers.get('content-type'), 'application/pdf');
        assert.equal(download.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(download.headers.get('cache-control'), 'private, no-store');
        assert.match(download.headers.get('content-disposition') || '', /^attachment;/);
      } finally {
        Session.findOne = origSessionFind;
        User.findById = origUserFind;
        CoverLetter.findOne = origFindOne;
        Object.defineProperty(mongoose.connection, 'readyState', {
          value: origReadyState,
          configurable: true,
        });
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
