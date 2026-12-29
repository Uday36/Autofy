import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { createApp } = await import('../src/app.js');
const { JobAnalysis } = await import('../src/models/JobAnalysis.js');
const { OptimizedResume } = await import('../src/models/OptimizedResume.js');
const { Session } = await import('../src/models/Session.js');
const { User } = await import('../src/models/User.js');
const { runGeminiResumeOptimization } = await import('../src/services/aiProviderService.js');
const {
  deleteOptimizedResumeById,
  generateOptimizedResume,
  getOptimizedResumeById,
  getOptimizedResumePdfDownload,
  listOptimizedResumes,
  updateOptimizedResume,
} = await import('../src/services/optimizedResumeService.js');
const { generateOptimizedResumePdf } = await import('../src/services/pdfGeneratorService.js');
const {
  buildBaselineResumeData,
  guardOptimizedResume,
} = await import('../src/services/resumeOptimizationGuardService.js');
const { signAccessToken } = await import('../src/services/tokenService.js');
const {
  optimizeResumeSchema,
  updateOptimizedResumeSchema,
} = await import('../src/validators/optimizedResumeValidators.js');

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

function createInMemoryOptimizedModel() {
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
    otherWebsite: '',
  },
  summary: 'Backend engineer building Express APIs with Node.js and MongoDB.',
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
      responsibilities: ['Built Express REST APIs serving MongoDB workloads.'],
    },
  ],
  internships: [],
  projects: [
    {
      name: 'Autofy API',
      description: 'Authentication and resume parsing service in Node.js.',
      technologies: ['Node.js', 'MongoDB'],
      projectUrl: 'https://github.com/janedoe/autofy',
      githubUrl: '',
    },
  ],
  education: [
    {
      institution: 'Example Institute of Technology',
      degree: 'B.Tech',
      field: 'Computer Science',
      startYear: '2019',
      endYear: '2023',
      grade: '8.7',
    },
  ],
  certifications: [{ name: 'MongoDB Developer Associate', issuer: 'MongoDB', date: '2024' }],
  achievements: [],
  languages: [{ name: 'English', proficiency: 'Fluent' }],
};

describe('Phase 10 baseline builder & anti-hallucination guard', () => {
  it('blocks unsupported skills, invented projects, altered facts, and fabricated metrics', () => {
    const baseline = buildBaselineResumeData(SAMPLE_PROFILE, {
      skills: ['Docker'],
    });

    const guarded = guardOptimizedResume({
      aiOutput: {
        sectionOrder: ['skills', 'experience', 'summary'],
        summary: 'Backend engineer who reduced latency by 45% using Kubernetes.',
        skills: ['Node.js', 'Kubernetes', 'Docker', 'Rust'],
        experience: [
          {
            company: 'Fake Google Corp',
            jobTitle: 'Staff Architect',
            bullets: ['Scaled REST APIs to 10,000+ users and saved $50k annually.'],
          },
          {
            company: 'Invented Company',
            jobTitle: 'CTO',
            bullets: ['Led 200 engineers.'],
          },
        ],
        projects: [
          {
            name: 'Fake Blockchain App',
            description: 'Built DeFi protocol.',
          },
          {
            name: 'Autofy API',
            description: 'Node.js authentication and resume parsing backend.',
          },
        ],
        changes: [
          { section: 'skills', description: 'Moved Node.js and Docker first.', reason: 'Relevant to role.' },
        ],
      },
      baseline,
      profile: SAMPLE_PROFILE,
      resumeParsedData: { skills: ['Docker'] },
      jobAnalysis: {
        matching: {
          missingSkills: [{ skill: 'Kubernetes', priority: 'mandatory' }],
        },
      },
    });

    // Contact & education & certification preserved verbatim.
    assert.equal(guarded.resumeContent.contact.fullName, 'Jane Doe');
    assert.equal(guarded.resumeContent.education[0].institution, 'Example Institute of Technology');
    assert.equal(guarded.resumeContent.certifications[0].name, 'MongoDB Developer Associate');

    // Unsupported skills stripped.
    assert.ok(guarded.resumeContent.skills.includes('Node.js'));
    assert.ok(guarded.resumeContent.skills.includes('Docker'));
    assert.equal(guarded.resumeContent.skills.includes('Kubernetes'), false);
    assert.equal(guarded.resumeContent.skills.includes('Rust'), false);

    // Fabricated company/title/extra entry rejected; real facts retained.
    assert.equal(guarded.resumeContent.experience.length, 1);
    assert.equal(guarded.resumeContent.experience[0].company, 'Beta Corp');
    assert.equal(guarded.resumeContent.experience[0].jobTitle, 'Backend Engineer');
    assert.equal(guarded.resumeContent.experience[0].endDate, 'Present');
    // Bullet with unverified metric reverted to original bullet.
    assert.match(guarded.resumeContent.experience[0].bullets[0], /Built Express REST APIs/);

    // Summary with fabricated 45% metric reverted.
    assert.equal(/45%/.test(guarded.resumeContent.summary), false);

    // Fake project removed; real project preserved.
    assert.equal(guarded.resumeContent.projects.length, 1);
    assert.equal(guarded.resumeContent.projects[0].name, 'Autofy API');

    assert.ok(guarded.warnings.length >= 4);
    assert.ok(guarded.missingInformation.some((m) => m.includes('Kubernetes')));
  });
});

describe('Phase 10 ATS-friendly PDF generator', () => {
  it('generates a valid selectable-text PDF 1.4 parseable by pdfjs-dist and supports multi-page overflow', async () => {
    const baseline = buildBaselineResumeData(SAMPLE_PROFILE, null);
    const pdf = generateOptimizedResumePdf({
      resumeContent: baseline,
      title: 'Backend Engineer - Acme Corp',
    });

    assert.equal(pdf.mimeType, 'application/pdf');
    assert.equal(pdf.fileName, 'Backend_Engineer_Acme_Corp.pdf');
    assert.equal(pdf.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(pdf.buffer.toString('latin1').includes('%%EOF'));

    // Round-trip extract text with the existing pdfjs-dist dependency!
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
    assert.match(text, /Beta Corp/);
    assert.match(text, /Example Institute of Technology/);

    // Multi-page pagination check.
    const longContent = {
      ...baseline,
      experience: Array.from({ length: 12 }, (_, i) => ({
        company: `Company ${i + 1}`,
        jobTitle: 'Software Engineer',
        location: 'Remote',
        startDate: '2020',
        endDate: '2024',
        bullets: [
          'Developed maintainable backend REST API services using Node.js, Express, and MongoDB.',
          'Reviewed pull requests, added automated tests, and improved deployment consistency.',
        ],
      })),
    };
    const multiPdf = generateOptimizedResumePdf({
      resumeContent: longContent,
      title: 'Long Resume',
    });
    assert.ok(multiPdf.pageCount >= 2);
  });
});

describe('Phase 10 AI provider failures', () => {
  it('handles missing key (503), timeout (504), rate limit (429), and malformed JSON (502)', async () => {
    const baseline = buildBaselineResumeData(SAMPLE_PROFILE, null);
    await assert.rejects(
      () => runGeminiResumeOptimization({ baseline, jobAnalysis: {} }, { apiKey: '' }),
      (err) => err.statusCode === 503 && err.code === 'AI_NOT_CONFIGURED'
    );

    await assert.rejects(
      () =>
        runGeminiResumeOptimization(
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
        runGeminiResumeOptimization(
          { baseline, jobAnalysis: {} },
          { apiKey: 'fake-key', fetchImpl: async () => ({ ok: false, status: 429 }) }
        ),
      (err) => err.statusCode === 429 && err.code === 'AI_RATE_LIMITED'
    );

    await assert.rejects(
      () =>
        runGeminiResumeOptimization(
          { baseline, jobAnalysis: {} },
          {
            apiKey: 'fake-key',
            fetchImpl: async () => ({
              ok: true,
              json: async () => ({ candidates: [{ content: { parts: [{ text: 'bad {' }] } }] }),
            }),
          }
        ),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });
});

describe('Phase 10 validation, ownership isolation, and HTTP endpoints', () => {
  it('validates payloads and rejects injected userId or unsafe URLs', () => {
    const validId = new mongoose.Types.ObjectId().toString();
    assert.equal(optimizeResumeSchema.safeParse({ jobAnalysisId: 'bad' }).success, false);
    assert.equal(
      optimizeResumeSchema.safeParse({ jobAnalysisId: validId, userId: validId }).success,
      false
    );
    assert.equal(optimizeResumeSchema.safeParse({ jobAnalysisId: validId }).success, true);

    assert.equal(updateOptimizedResumeSchema.safeParse({}).success, false);
    assert.equal(
      updateOptimizedResumeSchema.safeParse({
        resumeContent: {
          contact: {
            fullName: 'Jane',
            email: '',
            phone: '',
            location: '',
            links: {
              linkedin: 'javascript:alert(1)',
              github: '',
              portfolio: '',
              otherWebsite: '',
            },
          },
          summary: '',
          skills: [],
          experience: [],
          internships: [],
          projects: [],
          education: [],
          certifications: [],
          achievements: [],
          languages: [],
        },
      }).success,
      false
    );
  });

  it('enforces user isolation, keeps original profile/resume intact, supports edit & PDF download', async () => {
    const prevReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const userA = new mongoose.Types.ObjectId();
      const userB = new mongoose.Types.ObjectId();
      const analysisId = new mongoose.Types.ObjectId();

      const analysisDoc = {
        _id: analysisId,
        userId: userA,
        jobInfo: { jobTitle: 'Backend Engineer', companyName: 'Acme Corp', location: 'Remote' },
        matching: { matchingSkills: [{ skill: 'Node.js', priority: 'mandatory', matchLevel: 'confirmed' }], missingSkills: [] },
        securityFlags: [],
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
      const ProfileModel = { findOne: () => createFakeQuery(profileDoc) };
      const ResumeModel = { findOne: () => createFakeQuery(resumeDoc) };
      const OptimizedModel = createInMemoryOptimizedModel();

      // User B cannot generate from User A's analysis.
      await assert.rejects(
        () =>
          generateOptimizedResume(
            { userId: userB, jobAnalysisId: String(analysisId) },
            { AnalysisModel, ProfileModel, ResumeModel, OptimizedModel, aiOptimizer: async () => ({}) }
          ),
        (err) => err.statusCode === 404
      );

      // User A generates successfully without mutating profile or resume.
      const created = await generateOptimizedResume(
        { userId: userA, jobAnalysisId: String(analysisId) },
        {
          AnalysisModel,
          ProfileModel,
          ResumeModel,
          OptimizedModel,
          aiOptimizer: async () => ({
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            optimization: {
              summary: 'Backend engineer specializing in Node.js, Express, and MongoDB APIs.',
              skills: ['Node.js', 'Express', 'MongoDB'],
              changes: [{ section: 'summary', description: 'Tailored wording.', reason: 'Role match.' }],
            },
          }),
        }
      );

      assert.equal(JSON.stringify(profileDoc), profileBefore);
      assert.equal(JSON.stringify(resumeDoc), resumeBefore);

      const id = created.optimizedResume.id;
      const listA = await listOptimizedResumes({ userId: userA }, { OptimizedModel });
      const listB = await listOptimizedResumes({ userId: userB }, { OptimizedModel });
      assert.equal(listA.items.length, 1);
      assert.equal(listB.items.length, 0);

      await assert.rejects(
        () => getOptimizedResumeById({ userId: userB, optimizedResumeId: id }, { OptimizedModel }),
        (err) => err.statusCode === 404
      );
      await assert.rejects(
        () =>
          updateOptimizedResume(
            { userId: userB, optimizedResumeId: id, patch: { title: 'Hacked' } },
            { OptimizedModel }
          ),
        (err) => err.statusCode === 404
      );
      await assert.rejects(
        () => getOptimizedResumePdfDownload({ userId: userB, optimizedResumeId: id }, { OptimizedModel }),
        (err) => err.statusCode === 404
      );
      await assert.rejects(
        () => deleteOptimizedResumeById({ userId: userB, optimizedResumeId: id }, { OptimizedModel }),
        (err) => err.statusCode === 404
      );

      // User A edits title and downloads PDF containing updated content.
      const updated = await updateOptimizedResume(
        { userId: userA, optimizedResumeId: id, patch: { title: 'Jane Doe - Acme Backend' } },
        { OptimizedModel }
      );
      assert.equal(updated.optimizedResume.title, 'Jane Doe - Acme Backend');

      const pdf = await getOptimizedResumePdfDownload(
        { userId: userA, optimizedResumeId: id },
        { OptimizedModel }
      );
      assert.equal(pdf.mimeType, 'application/pdf');
      assert.equal(pdf.fileName, 'Jane_Doe_Backend_Engineer.pdf');
      assert.doesNotMatch(pdf.fileName, /autofy|ai|optimized|tailored|customized/i);

      const deleted = await deleteOptimizedResumeById(
        { userId: userA, optimizedResumeId: id },
        { OptimizedModel }
      );
      assert.equal(deleted.deleted, true);
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevReadyState,
        configurable: true,
      });
    }
  });

  it('requires authentication and returns safe PDF download headers on HTTP endpoints', async () => {
    const app = createApp();
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const unauth = await fetch(`${baseUrl}/api/optimized-resumes`);
      assert.equal(unauth.status, 401);

      const userId = new mongoose.Types.ObjectId();
      const sessionId = new mongoose.Types.ObjectId();
      const origSessionFind = Session.findOne;
      const origUserFind = User.findById;
      const origOptFindOne = OptimizedResume.findOne;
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
      const fakeResumeId = new mongoose.Types.ObjectId();
      OptimizedResume.findOne = () =>
        createFakeQuery({
          _id: fakeResumeId,
          userId,
          title: 'Acme Backend',
          resumeContent: buildBaselineResumeData(SAMPLE_PROFILE, null),
        });
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

      try {
        const { accessToken } = signAccessToken({
          userId: String(userId),
          sessionId: String(sessionId),
        });

        const badId = await fetch(`${baseUrl}/api/optimized-resumes/not-valid`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        assert.equal(badId.status, 400);

        const download = await fetch(`${baseUrl}/api/optimized-resumes/${fakeResumeId}/download`, {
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
        OptimizedResume.findOne = origOptFindOne;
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

assert.ok(JobAnalysis);
