import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { createApp } = await import('../src/app.js');
const {
  ProfessionalProfile,
  decodeFieldOrigins,
  encodeFieldOrigins,
  toPublicProfile,
} = await import('../src/models/ProfessionalProfile.js');
const { Resume } = await import('../src/models/Resume.js');
const { Session } = await import('../src/models/Session.js');
const { User } = await import('../src/models/User.js');
const { signAccessToken } = await import('../src/services/tokenService.js');
const {
  getProfile,
  getResumeProfileComparison,
  syncProfileFromResume,
  updateProfile,
} = await import('../src/services/profileService.js');
const {
  applyResumeSyncDecisions,
  buildResumeComparison,
  mapResumeToProfileDraft,
} = await import('../src/services/profileSyncService.js');
const {
  resumeSyncSchema,
  updateProfileSchema,
} = await import('../src/validators/profileValidators.js');

function createFakeQuery(result) {
  return {
    lean() {
      return Promise.resolve(result ? structuredClone(result) : null);
    },
    then(resolve, reject) {
      return Promise.resolve(result ? structuredClone(result) : null).then(resolve, reject);
    },
  };
}

function createInMemoryProfileModel() {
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
          ...structuredClone(update.$set),
        };
        store.push(doc);
      } else {
        Object.assign(doc, structuredClone(update.$set), { updatedAt: now });
      }
      return structuredClone(doc);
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
  };
}

describe('Profile validation schemas', () => {
  it('rejects client-supplied userId, unsafe URLs, invalid emails, and empty payloads', () => {
    assert.equal(updateProfileSchema.safeParse({}).success, false);
    assert.equal(
      updateProfileSchema.safeParse({ userId: '507f1f77bcf86cd799439011', summary: 'x' }).success,
      false
    );
    assert.equal(
      updateProfileSchema.safeParse({ personal: { email: 'not-an-email' } }).success,
      false
    );
    assert.equal(
      updateProfileSchema.safeParse({ links: { portfolio: 'javascript:alert(1)' } }).success,
      false
    );
    assert.equal(
      updateProfileSchema.safeParse({
        projects: [{ name: 'Demo', projectUrl: 'data:text/html,boom' }],
      }).success,
      false
    );
    assert.equal(
      resumeSyncSchema.safeParse({
        decisions: [{ changeId: 'personal.fullName', action: 'overwrite' }],
      }).success,
      false
    );

    const valid = updateProfileSchema.safeParse({
      personal: { fullName: 'Jane Doe', email: 'JANE@EXAMPLE.COM' },
      links: { linkedin: 'https://linkedin.com/in/janedoe' },
      education: [{ institution: 'MIT', degree: 'B.S.', startYear: '2020', endYear: '2024' }],
      projects: [{ name: 'Autofy', technologies: ['React', 'Node.js'] }],
    });
    assert.equal(valid.success, true);
    assert.equal(valid.data.personal.email, 'jane@example.com');
  });
});

describe('Resume-to-profile mapping & smart sync engine', () => {
  it('maps internships separately and leaves missing fields blank', () => {
    const draft = mapResumeToProfileDraft({
      fullName: 'Alex Rivera',
      email: 'alex@example.com',
      skills: ['JavaScript', 'javascript', 'Node.js'],
      experience: [
        'Software Engineer Intern at Acme — Built REST APIs',
        'Backend Engineer at Beta Corp — Scaled services',
      ],
      education: ['Example University (2020-2024)'],
    });

    assert.equal(draft.personal.fullName, 'Alex Rivera');
    assert.equal(draft.personal.phone, '');
    assert.deepEqual(draft.skills.technical, ['JavaScript', 'Node.js']);
    assert.equal(draft.internships.length, 1);
    assert.equal(draft.experience.length, 1);
    assert.equal(draft.education[0].startYear, '2020');
    assert.equal(draft.education[0].endYear, '2024');
    assert.equal(draft.education[0].degree, '');
  });

  it('protects manual edits, prevents empty overwrites, and applies only accepted changes', () => {
    const existingProfile = {
      personal: {
        fullName: 'Manual Name',
        email: 'manual@example.com',
        phone: '+1 555 0199',
        location: '',
      },
      links: { linkedin: '', github: '', portfolio: '', otherWebsite: '' },
      summary: 'My manually crafted summary.',
      skills: {
        technical: ['React'],
        programming: ['JavaScript'],
        frameworks: [],
        tools: [],
        databases: [],
      },
      education: [],
      experience: [],
      internships: [],
      projects: [
        {
          id: 'proj-1',
          name: 'Manual Project',
          description: 'Built by me',
          technologies: ['Node.js'],
          projectUrl: '',
          githubUrl: '',
          source: 'manual',
        },
      ],
      certifications: [],
      achievements: [],
      languages: [],
      fieldOrigins: {
        'personal.fullName': 'manual',
        'personal.phone': 'manual',
        summary: 'manual',
      },
    };

    const resumeParsedData = {
      fullName: 'Resume Name', // conflicts with manual value
      email: 'manual@example.com', // identical -> should not show as change
      phone: '', // empty -> must never overwrite or propose erasure
      location: 'Austin, TX', // missing -> safe to add
      links: { linkedin: 'https://linkedin.com/in/manual', github: '', portfolio: '' },
      summary: '', // empty -> must never erase existing summary
      skills: ['React', 'TypeScript', 'Docker'], // React already exists -> skip duplicate
      projects: ['CLI Tool — Fast build helper'],
    };

    const { changes, summary } = buildResumeComparison({
      profileDoc: existingProfile,
      resumeParsedData,
    });

    const fullNameChange = changes.find((c) => c.changeId === 'personal.fullName');
    assert.equal(fullNameChange.kind, 'changed');
    assert.equal(fullNameChange.protectsManual, true);
    assert.equal(fullNameChange.recommendedAction, 'reject');

    assert.equal(changes.some((c) => c.changeId === 'personal.email'), false);
    assert.equal(changes.some((c) => c.changeId === 'personal.phone'), false);
    assert.equal(changes.some((c) => c.changeId === 'summary'), false);
    assert.equal(changes.some((c) => c.proposedValue === 'React'), false);
    assert.equal(summary.protectedManualCount, 1);

    const locationChange = changes.find((c) => c.changeId === 'personal.location');
    const tsChange = changes.find((c) => c.proposedValue === 'TypeScript');
    const projChange = changes.find((c) => c.section === 'projects');

    // Accept location & TypeScript & new project; reject conflicting fullName & Docker.
    const { nextProfile, appliedCount } = applyResumeSyncDecisions({
      profileState: existingProfile,
      resumeParsedData,
      decisions: [
        { changeId: fullNameChange.changeId, action: 'reject' },
        { changeId: locationChange.changeId, action: 'accept' },
        { changeId: tsChange.changeId, action: 'accept' },
        { changeId: projChange.changeId, action: 'accept' },
      ],
    });

    assert.equal(appliedCount, 3);
    assert.equal(nextProfile.personal.fullName, 'Manual Name'); // manual preserved!
    assert.equal(nextProfile.personal.phone, '+1 555 0199'); // empty resume kept phone!
    assert.equal(nextProfile.summary, 'My manually crafted summary.'); // empty kept summary!
    assert.equal(nextProfile.personal.location, 'Austin, TX');
    assert.equal(nextProfile.fieldOrigins['personal.location'], 'user_confirmed');
    assert.equal(nextProfile.skills.technical.includes('TypeScript'), true);
    assert.equal(nextProfile.skills.technical.includes('Docker'), false);
    assert.equal(nextProfile.projects.length, 2); // manual project preserved!
    assert.equal(nextProfile.projects[0].name, 'Manual Project');

    // Re-running comparison with same resume produces no duplicate suggestions for accepted items.
    const secondPass = buildResumeComparison({
      profileDoc: nextProfile,
      resumeParsedData,
    });
    assert.equal(secondPass.changes.some((c) => c.changeId === 'personal.location'), false);
    assert.equal(secondPass.changes.some((c) => c.proposedValue === 'TypeScript'), false);
    assert.equal(secondPass.changes.some((c) => c.section === 'projects'), false);
  });
});

describe('Profile service persistence & user ownership isolation', () => {
  it('creates, updates sections safely without wiping others, syncs, and isolates users', async () => {
    const userA = new mongoose.Types.ObjectId().toString();
    const userB = new mongoose.Types.ObjectId().toString();
    const ProfileModel = createInMemoryProfileModel();
    const ResumeModel = createInMemoryResumeModel();

    const originalReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });

    try {
      const empty = await getProfile({ userId: userA }, { ProfileModel });
      assert.equal(empty.exists, false);

      // Save personal section
      await updateProfile(
        {
          userId: userA,
          patch: {
            personal: { fullName: 'Sam Lee', email: 'sam@example.com' },
            projects: [{ name: 'Portfolio', description: 'Personal site', technologies: ['React'] }],
          },
        },
        { ProfileModel }
      );

      // Save skills only -> must NOT erase personal or projects!
      const updated = await updateProfile(
        {
          userId: userA,
          patch: {
            skills: { programming: ['JavaScript', 'javascript', 'Python'] },
          },
        },
        { ProfileModel }
      );
      assert.equal(updated.profile.personal.fullName, 'Sam Lee');
      assert.equal(updated.profile.projects.length, 1);
      assert.deepEqual(updated.profile.skills.programming, ['JavaScript', 'Python']);
      assert.equal(updated.profile.fieldOrigins['personal.fullName'], 'manual');

      // User B cannot see User A's profile or resume
      const userBProfile = await getProfile({ userId: userB }, { ProfileModel });
      assert.equal(userBProfile.exists, false);
      assert.equal(userBProfile.profile.personal.fullName, '');

      // Seed a resume owned by User A only
      ResumeModel.store.push({
        _id: new mongoose.Types.ObjectId(),
        userId: userA,
        originalFileName: 'sam.pdf',
        parsedData: {
          fullName: 'Samuel Lee',
          location: 'Seattle, WA',
          skills: ['Docker'],
        },
      });

      await assert.rejects(
        () => getResumeProfileComparison({ userId: userB }, { ProfileModel, ResumeModel }),
        { statusCode: 404, code: 'RESUME_NOT_FOUND' }
      );

      const comparison = await getResumeProfileComparison(
        { userId: userA },
        { ProfileModel, ResumeModel }
      );
      const loc = comparison.changes.find((c) => c.changeId === 'personal.location');
      const synced = await syncProfileFromResume(
        {
          userId: userA,
          decisions: [{ changeId: loc.changeId, action: 'accept' }],
        },
        { ProfileModel, ResumeModel }
      );
      assert.equal(synced.appliedCount, 1);
      assert.equal(synced.profile.personal.fullName, 'Sam Lee'); // manual kept
      assert.equal(synced.profile.personal.location, 'Seattle, WA');
      assert.equal(synced.profile.projects.length, 1); // manual kept
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: originalReadyState,
        configurable: true,
      });
    }
  });
});

describe('Mongoose fieldOrigins encoding & serialization', () => {
  it('encodes dotted API keys safely for MongoDB Map storage and decodes cleanly', async () => {
    const apiOrigins = {
      'personal.fullName': 'manual',
      'personal.location': 'user_confirmed',
      'links.linkedin': 'resume',
      summary: 'manual',
    };

    const encoded = encodeFieldOrigins(apiOrigins);
    assert.equal(Object.keys(encoded).some((key) => key.includes('.')), false);
    assert.equal(encoded.personal__fullName, 'manual');
    assert.equal(encoded.personal__location, 'user_confirmed');
    assert.equal(encoded.links__linkedin, 'resume');
    assert.equal(encoded.summary, 'manual');

    const decoded = decodeFieldOrigins(encoded);
    assert.deepEqual(decoded, apiOrigins);

    // Real Mongoose document instantiation & validation must succeed with encoded keys
    const doc = new ProfessionalProfile({
      userId: new mongoose.Types.ObjectId(),
      personal: { fullName: 'Jane Doe', email: 'jane@example.com' },
      fieldOrigins: encoded,
    });
    await doc.validate();

    const publicProfile = toPublicProfile(doc);
    assert.equal('$__' in publicProfile, false);
    assert.equal('_doc' in publicProfile, false);
    assert.deepEqual(publicProfile.fieldOrigins, apiOrigins);

    // Passing dotted keys directly into Mongoose Map must fail (documents the root cause)
    const badDoc = new ProfessionalProfile({
      userId: new mongoose.Types.ObjectId(),
      fieldOrigins: apiOrigins,
    });
    await assert.rejects(() => badDoc.validate());
  });
});

describe('Profile API HTTP endpoints', () => {
  it('serves GET /api/profile, comparison, and POST /api/profile/resume-sync end-to-end', async () => {
    const userId = new mongoose.Types.ObjectId();
    const sessionId = new mongoose.Types.ObjectId();
    const resumeId = new mongoose.Types.ObjectId();

    const profileStore = [];
    const resumeDoc = {
      _id: resumeId,
      userId,
      originalFileName: 'candidate.pdf',
      uploadedAt: new Date('2026-12-26T00:00:00.000Z'),
      parsedAt: new Date('2026-12-26T00:00:00.000Z'),
      parsedData: {
        fullName: 'Resume Name',
        email: 'candidate@example.com',
        phone: '',
        location: 'Bengaluru, India',
        links: { linkedin: 'https://linkedin.com/in/candidate', github: '', portfolio: '' },
        summary: '',
        skills: ['JavaScript', 'MongoDB'],
      },
    };

    const origReadyState = mongoose.connection.readyState;
    const origSessionFindOne = Session.findOne;
    const origUserFindById = User.findById;
    const origResumeFindOne = Resume.findOne;
    const origProfileFindOne = ProfessionalProfile.findOne;
    const origProfileFindOneAndUpdate = ProfessionalProfile.findOneAndUpdate;

    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    Session.findOne = () =>
      createFakeQuery({ _id: sessionId, userId, revokedAt: null, expiresAt: new Date(Date.now() + 60_000) });
    User.findById = async () => ({
      _id: userId,
      email: 'candidate@example.com',
      emailVerified: true,
      providers: ['email'],
      status: 'active',
    });
    Resume.findOne = (filter) =>
      createFakeQuery(String(filter.userId) === String(userId) ? resumeDoc : null);
    ProfessionalProfile.findOne = (filter) =>
      createFakeQuery(profileStore.find((p) => String(p.userId) === String(filter.userId)) || null);
    ProfessionalProfile.findOneAndUpdate = async (filter, update) => {
      // Assert stored Map keys contain zero dots before persisting
      const originsToStore = update.$set?.fieldOrigins || {};
      assert.equal(Object.keys(originsToStore).some((k) => k.includes('.')), false);

      let doc = profileStore.find((p) => String(p.userId) === String(filter.userId)) || null;
      if (!doc) {
        doc = { _id: new mongoose.Types.ObjectId(), ...structuredClone(update.$set) };
        profileStore.push(doc);
      } else {
        Object.assign(doc, structuredClone(update.$set));
      }
      return structuredClone(doc);
    };

    const { accessToken } = signAccessToken({
      userId: userId.toString(),
      sessionId: sessionId.toString(),
    });
    const authHeaders = {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };

    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });
    const { port } = server.address();
    const base = `http://localhost:${port}`;

    try {
      // 1. No profile yet
      const initialRes = await fetch(`${base}/api/profile`, { headers: authHeaders });
      assert.equal(initialRes.status, 200);
      const initialBody = await initialRes.json();
      assert.equal(initialBody.exists, false);

      // 2. Save manual fullName & phone (must encode fieldOrigins without dots)
      const putRes = await fetch(`${base}/api/profile`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          personal: { fullName: 'Manual Name', phone: '+91 9876543210' },
          summary: 'Manual summary.',
        }),
      });
      assert.equal(putRes.status, 200);
      const putBody = await putRes.json();
      assert.equal(putBody.profile.fieldOrigins['personal.fullName'], 'manual');

      // 3. Resume comparison shows protected manual fullName & missing location
      const cmpRes = await fetch(`${base}/api/profile/resume-comparison`, {
        headers: authHeaders,
      });
      assert.equal(cmpRes.status, 200);
      const cmpBody = await cmpRes.json();
      const nameChange = cmpBody.changes.find((c) => c.changeId === 'personal.fullName');
      const locChange = cmpBody.changes.find((c) => c.changeId === 'personal.location');
      assert.equal(nameChange.protectsManual, true);
      assert.equal(cmpBody.changes.some((c) => c.changeId === 'personal.phone'), false);

      // 4. Sync accepted location & reject conflicting fullName
      const syncRes = await fetch(`${base}/api/profile/resume-sync`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          decisions: [
            { changeId: nameChange.changeId, action: 'reject' },
            { changeId: locChange.changeId, action: 'accept' },
          ],
        }),
      });
      assert.equal(syncRes.status, 200);
      const syncBody = await syncRes.json();
      assert.equal(syncBody.appliedCount, 1);
      assert.equal(syncBody.profile.personal.fullName, 'Manual Name');
      assert.equal(syncBody.profile.personal.phone, '+91 9876543210');
      assert.equal(syncBody.profile.summary, 'Manual summary.');
      assert.equal(syncBody.profile.personal.location, 'Bengaluru, India');
      assert.equal(syncBody.profile.fieldOrigins['personal.location'], 'user_confirmed');

      // 5. Re-open comparison: accepted location must not appear again
      const cmpAgainRes = await fetch(`${base}/api/profile/resume-comparison`, {
        headers: authHeaders,
      });
      assert.equal(cmpAgainRes.status, 200);
      const cmpAgainBody = await cmpAgainRes.json();
      assert.equal(cmpAgainBody.changes.some((c) => c.changeId === 'personal.location'), false);
    } finally {
      await new Promise((resolve) => server.close(resolve));
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: origReadyState,
        configurable: true,
      });
      Session.findOne = origSessionFindOne;
      User.findById = origUserFindById;
      Resume.findOne = origResumeFindOne;
      ProfessionalProfile.findOne = origProfileFindOne;
      ProfessionalProfile.findOneAndUpdate = origProfileFindOneAndUpdate;
    }
  });
});

describe('Profile API route authorization', () => {
  it('rejects unauthenticated access to every profile endpoint', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const srv = app.listen(0, () => resolve(srv));
    });
    const { port } = server.address();
    const base = `http://localhost:${port}`;

    try {
      const responses = await Promise.all([
        fetch(`${base}/api/profile`),
        fetch(`${base}/api/profile`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: 'Hello' }),
        }),
        fetch(`${base}/api/profile/resume-comparison`),
        fetch(`${base}/api/profile/resume-sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decisions: [] }),
        }),
      ]);
      for (const res of responses) {
        assert.equal(res.status, 401);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
