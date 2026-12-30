import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173,chrome-extension://dffcbapgnplmdaalbgegmljbjhcdehnf';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { createApp } = await import('../src/app.js');
const { Session } = await import('../src/models/Session.js');
const { User } = await import('../src/models/User.js');
const { deleteUserAccount, exportUserData } = await import('../src/services/accountService.js');
const { runGeminiJobAnalysis } = await import('../src/services/aiProviderService.js');
const { signAccessToken } = await import('../src/services/tokenService.js');

function cloneDoc(value) {
  if (value === null || value === undefined || typeof value !== 'object') return value;
  if (value instanceof mongoose.Types.ObjectId) return new mongoose.Types.ObjectId(value);
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(cloneDoc);
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = cloneDoc(v);
  return out;
}

function fakeQuery(result) {
  return {
    select() {
      return this;
    },
    sort() {
      return this;
    },
    lean() {
      return Promise.resolve(result ? cloneDoc(result) : result);
    },
    then(resolve, reject) {
      return Promise.resolve(result ? cloneDoc(result) : result).then(resolve, reject);
    },
  };
}

describe('Phase 12 account data export & permanent deletion', () => {
  it('exports only the authenticated user data and strips internal secrets/storage keys', async () => {
    const prevReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const userId = new mongoose.Types.ObjectId();
      const userDoc = {
        _id: userId,
        email: 'jane@example.com',
        emailVerified: true,
        providers: ['email'],
        status: 'active',
        createdAt: new Date(),
      };
      const resumeDoc = {
        _id: new mongoose.Types.ObjectId(),
        userId,
        originalFileName: 'jane.pdf',
        storedFileKey: `${userId}/secret-uuid.pdf`,
        sha256: 'deadbeef',
        mimeType: 'application/pdf',
        fileExtension: 'pdf',
        fileSizeBytes: 1234,
        parsingStatus: 'parsed',
        parsedData: { fullName: 'Jane Doe', skills: ['Node.js'] },
      };

      const exported = await exportUserData(
        { userId },
        {
          UserModel: { findById: () => fakeQuery(userDoc) },
          ProfileModel: { findOne: () => fakeQuery(null) },
          ResumeModel: { findOne: () => fakeQuery(resumeDoc) },
          AnalysisModel: { find: () => fakeQuery([]) },
          OptimizedModel: { find: () => fakeQuery([]) },
          CoverLetterModel: { find: () => fakeQuery([]) },
          AnswerMemoryModel: { find: () => fakeQuery([]) },
          PersonalQuestionModel: { find: () => fakeQuery([]) },
          PersonalAnswerModel: { find: () => fakeQuery([]) },
          QuestionAnswerLinkModel: { find: () => fakeQuery([]) },
          AutomationTaskModel: { find: () => fakeQuery([]) },
        }
      );

      assert.equal(exported.product, 'Autofy');
      assert.equal(exported.account.email, 'jane@example.com');
      assert.equal(exported.resume.originalFileName, 'jane.pdf');
      assert.deepEqual(exported.answerMemories, []);
      assert.equal('storedFileKey' in exported.resume, false);
      assert.equal('sha256' in exported.resume, false);
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevReadyState,
        configurable: true,
      });
    }
  });

  it('deletes private resume file and all user-scoped records without affecting other users', async () => {
    const prevReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      const userA = new mongoose.Types.ObjectId();
      const deletedFiles = [];
      const deletedFilters = [];

      const makeDelModel = (name) => ({
        async deleteMany(filter) {
          deletedFilters.push({ model: name, filter });
          return { deletedCount: 1 };
        },
        async deleteOne(filter) {
          deletedFilters.push({ model: name, filter });
          return { deletedCount: 1 };
        },
      });

      const res = await deleteUserAccount(
        { userId: userA },
        {
          UserModel: {
            findById: () => fakeQuery({ _id: userA, email: 'a@example.com' }),
            deleteOne: makeDelModel('User').deleteOne,
          },
          ResumeModel: {
            findOne: () => fakeQuery({ storedFileKey: `${userA}/file.pdf` }),
            deleteMany: makeDelModel('Resume').deleteMany,
          },
          SessionModel: makeDelModel('Session'),
          OtpModel: makeDelModel('EmailOtp'),
          ProfileModel: makeDelModel('ProfessionalProfile'),
          AnalysisModel: makeDelModel('JobAnalysis'),
          OptimizedModel: makeDelModel('OptimizedResume'),
          CoverLetterModel: makeDelModel('CoverLetter'),
          AnswerMemoryModel: makeDelModel('AnswerMemory'),
          PersonalQuestionModel: makeDelModel('PersonalQuestion'),
          PersonalAnswerModel: makeDelModel('PersonalAnswer'),
          QuestionAnswerLinkModel: makeDelModel('QuestionAnswerLink'),
          AutomationTaskModel: makeDelModel('AutomationTask'),
          EmailSendRecordModel: makeDelModel('EmailSendRecord'),
          deleteFile: async (key) => {
            deletedFiles.push(key);
          },
        }
      );

      assert.equal(res.deleted, true);
      assert.deepEqual(deletedFiles, [`${userA}/file.pdf`]);
      const modelsTouched = new Set(deletedFilters.map((d) => d.model));
      for (const expected of [
        'User',
        'Resume',
        'Session',
        'EmailOtp',
        'ProfessionalProfile',
        'JobAnalysis',
        'OptimizedResume',
        'CoverLetter',
      ]) {
        assert.equal(modelsTouched.has(expected), true, `Expected ${expected} cleanup`);
      }
      // Every userId-scoped deletion strictly includes userA.
      for (const entry of deletedFilters) {
        if (entry.model === 'EmailOtp') {
          assert.equal(entry.filter.email, 'a@example.com');
        } else if (entry.model === 'User') {
          assert.equal(String(entry.filter._id), String(userA));
        } else {
          assert.equal(String(entry.filter.userId), String(userA));
        }
      }
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevReadyState,
        configurable: true,
      });
    }
  });
});

describe('Phase 12 security hardening checks', () => {
  it('sends Gemini API key in x-goog-api-key header rather than URL query string', async () => {
    let capturedUrl = '';
    let capturedHeaders = {};

    await runGeminiJobAnalysis(
      { sanitizedJd: 'Backend engineer role requiring Node.js and MongoDB experience for APIs.' },
      {
        apiKey: 'test-header-key-value',
        fetchImpl: async (url, opts) => {
          capturedUrl = String(url);
          capturedHeaders = opts?.headers || {};
          return {
            ok: true,
            json: async () => ({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: JSON.stringify({
                          jobInfo: { jobTitle: 'Backend Engineer' },
                          matchingSkills: [],
                          missingSkills: [],
                          overallFitLevel: 'insufficient_profile_data',
                          overallSummary: 'Test response.',
                        }),
                      },
                    ],
                  },
                },
              ],
            }),
          };
        },
      }
    );

    assert.equal(capturedUrl.includes('test-header-key-value'), false);
    assert.equal(capturedUrl.includes('?key='), false);
    assert.equal(capturedHeaders['x-goog-api-key'], 'test-header-key-value');
  });

  it('enforces Helmet headers, explicit CORS, auth-first 401, and DELETE confirmation', async () => {
    const app = createApp();
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const health = await fetch(`${baseUrl}/api/health`);
      assert.equal(health.headers.get('x-powered-by'), null);
      assert.equal(health.headers.get('x-content-type-options'), 'nosniff');

      const blockedCors = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://malicious.example.org' },
      });
      assert.equal(blockedCors.status, 403);

      const unauthExport = await fetch(`${baseUrl}/api/account/export`);
      assert.equal(unauthExport.status, 401);

      const unauthDelete = await fetch(`${baseUrl}/api/account`, { method: 'DELETE' });
      assert.equal(unauthDelete.status, 401);

      // Authenticated DELETE without exact "DELETE" confirmation returns 400.
      const userId = new mongoose.Types.ObjectId();
      const sessionId = new mongoose.Types.ObjectId();
      const origSessionFind = Session.findOne;
      const origUserFind = User.findById;
      const origReadyState = mongoose.connection.readyState;

      Session.findOne = () =>
        fakeQuery({
          _id: sessionId,
          userId,
          revokedAt: null,
          expiresAt: new Date(Date.now() + 60_000),
        });
      User.findById = () =>
        fakeQuery({
          _id: userId,
          email: 'user@example.com',
          status: 'active',
          providers: ['email'],
        });
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

      try {
        const { accessToken } = signAccessToken({
          userId: String(userId),
          sessionId: String(sessionId),
        });

        const badConfirm = await fetch(`${baseUrl}/api/account`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ confirm: 'no' }),
        });
        assert.equal(badConfirm.status, 400);
      } finally {
        Session.findOne = origSessionFind;
        User.findById = origUserFind;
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
