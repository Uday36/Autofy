import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { ANSWER_SOURCES, ANSWER_STATUS } from '../../shared/constants.js';
import { createApp } from '../src/app.js';
import {
  handleCreateAnswerMemory,
  handleGenerateApplicationAnswers,
  handleUpdateAnswerMemory,
} from '../src/controllers/applicationAnswerController.js';
import { validateBody } from '../src/middleware/validate.js';
import { deleteUserAccount, exportUserData } from '../src/services/accountService.js';
import { runGeminiApplicationAnswers } from '../src/services/aiProviderService.js';
import {
  buildVerifiedCandidateSnapshot,
  classifyQuestionTopic,
  findRelevantMemoryEntries,
  guardApplicationAnswer,
  isSensitiveQuestion,
} from '../src/services/applicationAnswerGuardService.js';
import {
  createAnswerMemory,
  deleteAnswerMemory,
  generateApplicationAnswers,
  listAnswerMemories,
  updateAnswerMemory,
} from '../src/services/applicationAnswerService.js';
import {
  createAnswerMemorySchema,
  generateApplicationAnswersSchema,
  updateAnswerMemorySchema,
} from '../src/validators/applicationAnswerValidators.js';

function createLeanQuery(value) {
  return {
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    select() {
      return this;
    },
    async lean() {
      return value;
    },
  };
}

function withConnectedDb(fn) {
  return async () => {
    const hasOwn = Object.prototype.hasOwnProperty.call(mongoose.connection, 'readyState');
    const descriptor = hasOwn
      ? Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState')
      : null;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      if (hasOwn && descriptor) {
        Object.defineProperty(mongoose.connection, 'readyState', descriptor);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  };
}

const SAMPLE_PROFILE = {
  personal: { fullName: 'Jane Doe', email: 'jane@example.com', location: 'Austin, TX' },
  summary: 'Backend engineer specializing in Node.js REST APIs and MongoDB.',
  skills: {
    technical: ['REST APIs'],
    programming: ['JavaScript', 'Python'],
    frameworks: ['Express', 'React'],
    tools: ['Git'],
    databases: ['MongoDB'],
  },
  experience: [
    {
      company: 'Acme Corp',
      jobTitle: 'Backend Engineer',
      startDate: '2023',
      endDate: 'Present',
      current: true,
      responsibilities: ['Reduced API latency by 30% using MongoDB indexing.'],
    },
  ],
  internships: [],
  projects: [
    {
      name: 'Autofy',
      description: 'Built Chrome extension autofill engine in JavaScript.',
      technologies: ['JavaScript', 'React'],
    },
  ],
  education: [
    { institution: 'State University', degree: 'B.S.', field: 'Computer Science', endYear: '2023' },
  ],
  certifications: [],
  achievements: [],
};

describe('Priority 3 sensitive blocking, topic classification & hallucination guards', () => {
  it('blocks sensitive, compensation, authorization, demographic, and legal questions strictly', () => {
    const sensitive = [
      'What is your expected salary?',
      'Expected CTC in LPA',
      'What is your notice period?',
      'Availability to start',
      'Do you require visa sponsorship?',
      'Are you legally authorized to work?',
      'Are you willing to relocate?',
      'Date of birth',
      'Gender identity',
      'Nationality',
      'Ethnicity / race',
      'Disability status',
      'EEO self-identification',
      'I agree to the privacy policy and terms and conditions',
    ];
    for (const q of sensitive) {
      assert.equal(isSensitiveQuestion(q), true, `Expected sensitive: ${q}`);
    }

    const safe = [
      'Tell me about yourself.',
      'Why should we hire you?',
      'Why do you want to join our company?',
      'Describe your relevant experience.',
      'What makes you suitable for this role?',
      'Explain your projects and contributions.',
      'What are your strengths?',
    ];
    for (const q of safe) {
      assert.equal(isSensitiveQuestion(q), false, `Expected safe open-ended: ${q}`);
    }

    assert.equal(classifyQuestionTopic('Why should we hire you?'), 'why_hire_me');
    assert.equal(classifyQuestionTopic('Tell me about yourself'), 'tell_me_about_yourself');
    assert.equal(classifyQuestionTopic('Why do you want to join our company?'), 'why_company');
    assert.equal(classifyQuestionTopic('What are your strengths?'), 'strengths');
    assert.equal(classifyQuestionTopic('Explain your projects and contributions'), 'projects_contributions');
  });

  it('prevents hallucinated metrics, missing skills, stale company names, and empty evidence', () => {
    const snapshot = buildVerifiedCandidateSnapshot(SAMPLE_PROFILE, null);
    assert.equal(snapshot.hasEvidence, true);

    // Verified metric passes with high confidence.
    const verified = guardApplicationAnswer({
      questionItem: { fieldId: 'q1', label: 'Describe your relevant experience', fieldType: 'textarea' },
      aiAnswer: {
        status: ANSWER_STATUS.READY,
        answer: 'At Acme Corp, I built Node.js REST APIs and reduced API latency by 30% using MongoDB indexing.',
        confidence: 0.92,
        evidenceSources: ['profile.experience'],
        missingInformation: [],
      },
      snapshot,
      jobContext: { companyName: 'Beta Inc' },
    });
    assert.equal(verified.status, ANSWER_STATUS.READY);
    assert.equal(verified.confidence, 0.92);
    assert.equal(verified.warnings.length, 0);

    // Fabricated metric downgrades confidence below 0.85 and warns.
    const fabricatedMetric = guardApplicationAnswer({
      questionItem: { fieldId: 'q2', label: 'Why should we hire you?', fieldType: 'textarea' },
      aiAnswer: {
        status: ANSWER_STATUS.READY,
        answer: 'I increased revenue by 450% and saved $2M in infrastructure costs.',
        confidence: 0.95,
        evidenceSources: ['profile.experience'],
      },
      snapshot,
      jobContext: { companyName: 'Beta Inc' },
    });
    assert.ok(fabricatedMetric.confidence < 0.85);
    assert.ok(fabricatedMetric.warnings.length >= 1);

    // Missing JD skill claimed without learning qualifier warns and caps confidence.
    const missingSkill = guardApplicationAnswer({
      questionItem: { fieldId: 'q3', label: 'Why are you a good fit?', fieldType: 'textarea' },
      aiAnswer: {
        status: ANSWER_STATUS.READY,
        answer: 'I bring extensive Kubernetes production expertise to your team.',
        confidence: 0.91,
        evidenceSources: ['profile.skills'],
      },
      snapshot,
      jobContext: { companyName: 'Beta Inc' },
      jobAnalysis: { matching: { missingSkills: [{ skill: 'Kubernetes', priority: 'mandatory' }] } },
    });
    assert.ok(missingSkill.confidence < 0.85);
    assert.match(missingSkill.warnings[0], /Kubernetes/);

    // Stale company leakage from AnswerMemory warns and caps confidence.
    const staleMemory = guardApplicationAnswer({
      questionItem: { fieldId: 'q4', label: 'Why do you want to join our company?', fieldType: 'textarea' },
      aiAnswer: {
        status: ANSWER_STATUS.READY,
        answer: 'I am excited to join OldCorp to grow my backend API work.',
        confidence: 0.9,
        evidenceSources: ['profile.experience'],
        usedMemoryId: 'mem1',
      },
      snapshot,
      jobContext: { companyName: 'NewCorp' },
      relevantMemories: [
        {
          id: 'mem1',
          questionText: 'Why do you want to join our company?',
          normalizedTopic: 'why_company',
          answerText: 'I am excited to join OldCorp...',
          jobContextHint: 'Backend Engineer @ OldCorp',
        },
      ],
    });
    assert.ok(staleMemory.confidence < 0.85);
    assert.equal(staleMemory.memoryReevaluated, true);
    assert.match(staleMemory.warnings[0], /OldCorp/);

    // Missing evidence returns needs_input with empty answer.
    const emptySnapshot = buildVerifiedCandidateSnapshot(null, null);
    assert.equal(emptySnapshot.hasEvidence, false);
    const noEvidence = guardApplicationAnswer({
      questionItem: { fieldId: 'q5', label: 'Tell me about yourself', fieldType: 'textarea' },
      aiAnswer: {
        status: ANSWER_STATUS.READY,
        answer: 'I am a great engineer.',
        confidence: 0.95,
        evidenceSources: ['profile.summary'],
      },
      snapshot: emptySnapshot,
    });
    assert.equal(noEvidence.status, ANSWER_STATUS.NEEDS_INPUT);
    assert.equal(noEvidence.answer, '');
  });
});

describe('Priority 3 batch generation, AnswerMemory CRUD & ownership', () => {
  it(
    'processes mixed batches, never sends sensitive questions to AI, re-evaluates memory, and tracks usage',
    withConnectedDb(async () => {
      let capturedQuestions = null;
      let capturedMemories = null;
      let updatedIds = null;

      const memories = [
        {
          _id: '507f1f77bcf86cd799439011',
          userId: 'u1',
          questionText: 'What are your strengths?',
          normalizedTopic: 'strengths',
          answerText: 'Building reliable Node.js APIs and debugging performance bottlenecks.',
          jobContextHint: 'Backend Engineer @ OldCorp',
          usageCount: 0,
        },
      ];

      const result = await generateApplicationAnswers(
        {
          userId: 'u1',
          questions: [
            { fieldId: 'q_sal', label: 'Expected salary?', fieldType: 'text' },
            { fieldId: 'q_str', label: 'What are your strengths?', fieldType: 'textarea' },
            { fieldId: 'q_k8s', label: 'Describe your Kubernetes cluster migrations', fieldType: 'textarea' },
          ],
          jobContext: { companyName: 'NewCorp', jobTitle: 'Backend Engineer', jobDescription: 'Node.js MongoDB APIs' },
        },
        {
          ProfileModel: { findOne: () => createLeanQuery(SAMPLE_PROFILE) },
          ResumeModel: { findOne: () => createLeanQuery(null) },
          AnalysisModel: { findOne: () => createLeanQuery(null) },
          MemoryModel: {
            find: () => createLeanQuery(memories),
            updateMany: async (filter) => {
              updatedIds = filter._id.$in;
            },
          },
          aiRunner: async ({ questions, relevantMemoriesByField }) => {
            capturedQuestions = questions;
            capturedMemories = relevantMemoriesByField;
            return {
              provider: 'gemini',
              model: 'gemini-2.5-flash',
              answers: [
                {
                  fieldId: 'q_str',
                  status: ANSWER_STATUS.READY,
                  answer: 'My strengths are building reliable Node.js APIs and reducing latency, including a 30% improvement at Acme Corp.',
                  confidence: 0.91,
                  evidenceSources: ['profile.experience', 'profile.skills'],
                  usedMemoryId: '507f1f77bcf86cd799439011',
                  memoryReevaluated: true,
                },
                {
                  fieldId: 'q_k8s',
                  status: ANSWER_STATUS.NEEDS_INPUT,
                  answer: '',
                  confidence: 0,
                  evidenceSources: [],
                  missingInformation: ['No Kubernetes migration experience found in profile or resume.'],
                },
              ],
            };
          },
        }
      );

      // Sensitive question never sent to AI runner.
      assert.deepEqual(capturedQuestions.map((q) => q.fieldId), ['q_str', 'q_k8s']);
      assert.equal(capturedMemories.q_str.length, 1);
      assert.equal(result.meta.sensitiveBlocked, 1);
      assert.deepEqual(updatedIds, ['507f1f77bcf86cd799439011']);

      const byId = Object.fromEntries(result.answers.map((a) => [a.fieldId, a]));
      assert.equal(byId.q_sal.status, ANSWER_STATUS.SENSITIVE);
      assert.equal(byId.q_sal.answer, '');
      assert.equal(byId.q_str.status, ANSWER_STATUS.READY);
      assert.equal(byId.q_str.memoryReevaluated, true);
      assert.equal(byId.q_k8s.status, ANSWER_STATUS.NEEDS_INPUT);
      assert.equal(byId.q_k8s.answer, '');
    })
  );

  it(
    'supports AnswerMemory create/list/update/delete, rejects sensitive saves, and isolates users',
    withConnectedDb(async () => {
      const records = [];
      const MemoryModel = {
        async create(doc) {
          const created = {
            _id: '507f1f77bcf86cd799439099',
            ...doc,
            usageCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          records.push(created);
          return created;
        },
        find(filter) {
          return createLeanQuery(records.filter((r) => r.userId === filter.userId));
        },
        async findOne(filter) {
          const hit = records.find((r) => r._id === filter._id && r.userId === filter.userId);
          if (!hit) return null;
          return {
            ...hit,
            async save() {
              Object.assign(hit, this);
            },
          };
        },
        findOneAndDelete(filter) {
          const idx = records.findIndex((r) => r._id === filter._id && r.userId === filter.userId);
          const removed = idx >= 0 ? records.splice(idx, 1)[0] : null;
          return createLeanQuery(removed);
        },
      };

      await assert.rejects(
        () =>
          createAnswerMemory(
            { userId: 'u1', questionText: 'What is your expected salary?', answerText: '120k' },
            { MemoryModel }
          ),
        (err) => err.code === 'SENSITIVE_ANSWER_NOT_ALLOWED'
      );

      const saved = await createAnswerMemory(
        {
          userId: 'u1',
          questionText: 'What are your strengths?',
          answerText: 'Problem solving with Node.js and Express.',
          source: ANSWER_SOURCES.USER_CUSTOM,
          jobContextHint: 'Backend @ Acme',
        },
        { MemoryModel }
      );
      assert.equal(saved.normalizedTopic, 'strengths');

      // Other user cannot see, edit, or delete u1's saved answer.
      const otherList = await listAnswerMemories({ userId: 'u2' }, { MemoryModel });
      assert.equal(otherList.length, 0);
      await assert.rejects(
        () =>
          updateAnswerMemory(
            { userId: 'u2', id: saved.id, patch: { answerText: 'hijack' } },
            { MemoryModel }
          ),
        (err) => err.code === 'ANSWER_MEMORY_NOT_FOUND'
      );

      const edited = await updateAnswerMemory(
        { userId: 'u1', id: saved.id, patch: { answerText: 'Updated verified answer.' } },
        { MemoryModel }
      );
      assert.equal(edited.answerText, 'Updated verified answer.');
      assert.equal(edited.source, ANSWER_SOURCES.USER_EDITED);

      const deleted = await deleteAnswerMemory({ userId: 'u1', id: saved.id }, { MemoryModel });
      assert.equal(deleted.deleted, true);
      assert.equal(records.length, 0);
    })
  );

  it(
    'includes AnswerMemory in account export and deletes it during permanent account deletion',
    withConnectedDb(async () => {
      let deletedMemoriesFor = null;
      const exported = await exportUserData(
        { userId: 'u1' },
        {
          UserModel: { findById: () => createLeanQuery({ _id: 'u1', email: 'jane@example.com', status: 'active' }) },
          ProfileModel: { findOne: () => createLeanQuery(null) },
          ResumeModel: { findOne: () => createLeanQuery(null) },
          AnalysisModel: { find: () => createLeanQuery([]) },
          OptimizedModel: { find: () => createLeanQuery([]) },
          CoverLetterModel: { find: () => createLeanQuery([]) },
          AnswerMemoryModel: {
            find: () =>
              createLeanQuery([
                {
                  _id: 'm1',
                  questionText: 'Strengths?',
                  answerText: 'Debugging APIs',
                  normalizedTopic: 'strengths',
                  source: ANSWER_SOURCES.USER_CUSTOM,
                },
              ]),
          },
          PersonalQuestionModel: { find: () => createLeanQuery([]) },
          PersonalAnswerModel: { find: () => createLeanQuery([]) },
          QuestionAnswerLinkModel: { find: () => createLeanQuery([]) },
          AutomationTaskModel: { find: () => createLeanQuery([]) },
        }
      );
      assert.equal(exported.answerMemories.length, 1);
      assert.equal(exported.answerMemories[0].answerText, 'Debugging APIs');

      const noopDelete = { deleteMany: async () => ({ deletedCount: 0 }) };
      await deleteUserAccount(
        { userId: 'u1' },
        {
          UserModel: {
            findById: () => createLeanQuery({ _id: 'u1', email: 'jane@example.com' }),
            deleteOne: async () => ({ deletedCount: 1 }),
          },
          SessionModel: noopDelete,
          OtpModel: noopDelete,
          ProfileModel: noopDelete,
          ResumeModel: {
            findOne: () => createLeanQuery(null),
            deleteMany: async () => ({ deletedCount: 0 }),
          },
          AnalysisModel: noopDelete,
          OptimizedModel: noopDelete,
          CoverLetterModel: noopDelete,
          AnswerMemoryModel: {
            deleteMany: async (filter) => {
              deletedMemoriesFor = filter.userId;
              return { deletedCount: 1 };
            },
          },
          PersonalQuestionModel: noopDelete,
          PersonalAnswerModel: noopDelete,
          QuestionAnswerLinkModel: noopDelete,
          AutomationTaskModel: noopDelete,
          EmailSendRecordModel: noopDelete,
          deleteFile: async () => {},
        }
      );
      assert.equal(deletedMemoriesFor, 'u1');
    })
  );
});

describe('Priority 3 Zod validators & HTTP auth protection', () => {
  it('validates batch size, rejects userId injection, and protects endpoints with 401', async () => {
    const injected = generateApplicationAnswersSchema.safeParse({
      userId: 'evil',
      questions: [{ fieldId: 'q1', label: 'Why hire you?' }],
    });
    assert.equal(injected.success, false);

    const tooMany = generateApplicationAnswersSchema.safeParse({
      questions: Array.from({ length: 26 }, (_, i) => ({
        fieldId: `q${i}`,
        label: `Question ${i}?`,
      })),
    });
    assert.equal(tooMany.success, false);

    assert.equal(
      createAnswerMemorySchema.safeParse({ userId: 'evil', questionText: 'Why?', answerText: 'Hi' }).success,
      false
    );
    assert.equal(updateAnswerMemorySchema.safeParse({}).success, false);

    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;
    try {
      const genRes = await fetch(`${base}/api/application-answers/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: [{ fieldId: 'q1', label: 'Why?' }] }),
      });
      assert.equal(genRes.status, 401);

      const memRes = await fetch(`${base}/api/answer-memory`);
      assert.equal(memRes.status, 401);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('regression: passes validated req.body (not undefined req.validatedBody) from validateBody into all three controllers and rejects malformed payloads with 400', async () => {
    const runMiddlewareChain = (schema, handler, reqInit) =>
      new Promise((resolve) => {
        const req = { params: {}, query: {}, ...reqInit };
        const res = {
          statusCode: 200,
          status(code) {
            this.statusCode = code;
            return this;
          },
          json(body) {
            resolve({ type: 'json', statusCode: this.statusCode, body, req });
            return this;
          },
        };
        const validator = validateBody(schema);
        validator(req, res, (err) => {
          if (err) {
            resolve({ type: 'error', err, req });
            return;
          }
          Promise.resolve(
            handler(req, res, (handlerErr) => resolve({ type: 'error', err: handlerErr, req }))
          ).catch((unexpected) => resolve({ type: 'error', err: unexpected, req }));
        });
      });

    // 1. Valid POST /api/application-answers/generate payload reaches service cleanly (never TypeError on undefined.questions).
    const hasOwnReady = Object.prototype.hasOwnProperty.call(mongoose.connection, 'readyState');
    const prevReadyDescriptor = hasOwnReady
      ? Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState')
      : null;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });
    let validGen;
    try {
      validGen = await runMiddlewareChain(
        generateApplicationAnswersSchema,
        handleGenerateApplicationAnswers,
        {
          auth: { userId: '507f1f77bcf86cd799439011' },
          body: {
            questions: [{ fieldId: 'id:why', label: 'Why should we hire you?', fieldType: 'textarea' }],
            jobContext: { companyName: 'Acme Corp', jobTitle: 'Backend Engineer' },
          },
        }
      );
    } finally {
      if (hasOwnReady && prevReadyDescriptor) {
        Object.defineProperty(mongoose.connection, 'readyState', prevReadyDescriptor);
      } else {
        delete mongoose.connection.readyState;
      }
    }
    assert.equal(validGen.req.body.questions.length, 1);
    assert.equal(validGen.req.body.questions[0].fieldId, 'id:why');
    assert.equal(validGen.req.body.jobContext.companyName, 'Acme Corp');
    assert.equal(validGen.req.body.jobAnalysisId, null);
    assert.equal(validGen.type, 'error');
    assert.equal(validGen.err instanceof TypeError, false);
    assert.equal(validGen.err.code, 'DATABASE_UNAVAILABLE');
    assert.equal(validGen.err.statusCode, 503);

    // 2. Malformed / missing payloads return 400 VALIDATION_ERROR from validateBody.
    for (const badBody of [undefined, null, {}, { questions: [] }, { questions: 'bad' }]) {
      const badRes = await runMiddlewareChain(
        generateApplicationAnswersSchema,
        handleGenerateApplicationAnswers,
        {
          auth: { userId: '507f1f77bcf86cd799439011' },
          body: badBody,
        }
      );
      assert.equal(badRes.type, 'error');
      assert.equal(badRes.err.statusCode, 400);
      assert.equal(badRes.err.code, 'VALIDATION_ERROR');
    }

    // 3. Validated req.body reaches createAnswerMemory and updateAnswerMemory (verifies sensitive guard runs instead of TypeError).
    const prevReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      const createRes = await runMiddlewareChain(
        createAnswerMemorySchema,
        handleCreateAnswerMemory,
        {
          auth: { userId: '507f1f77bcf86cd799439011' },
          body: { questionText: 'What is your expected salary?', answerText: '120k' },
        }
      );
      assert.equal(createRes.type, 'error');
      assert.equal(createRes.err instanceof TypeError, false);
      assert.equal(createRes.err.statusCode, 400);
      assert.equal(createRes.err.code, 'SENSITIVE_ANSWER_NOT_ALLOWED');

      const updateRes = await runMiddlewareChain(
        updateAnswerMemorySchema,
        handleUpdateAnswerMemory,
        {
          auth: { userId: '507f1f77bcf86cd799439011' },
          params: { id: '507f1f77bcf86cd799439012' },
          body: { questionText: 'What is your notice period?' },
        }
      );
      assert.equal(updateRes.type, 'error');
      assert.equal(updateRes.err instanceof TypeError, false);
      assert.equal(updateRes.err.statusCode, 400);
      assert.equal(updateRes.err.code, 'SENSITIVE_ANSWER_NOT_ALLOWED');
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevReadyState,
        configurable: true,
      });
    }
  });
});

describe('Gemini provider error preservation & sanitized dev diagnostics', () => {
  it('maps 404/400/429/403/500/timeout accurately, handles missing text(), and redacts secrets in dev logs', async () => {
    const fakeKey = 'AIzaSyFakeSecretValue1234567890';
    const logged = [];
    const origError = console.error;
    console.error = (...args) => logged.push(args);

    const baseInput = {
      questions: [{ fieldId: 'q1', label: 'Why should we hire you?', fieldType: 'textarea' }],
      snapshot: { fullName: 'Test User', skills: ['Node.js'], experience: [], projects: [], education: [] },
      jobContext: { companyName: 'Acme', jobTitle: 'Engineer', jobDescription: 'Node.js APIs' },
      relevantMemoriesByField: {},
    };

    try {
      // 404 deprecated/missing model -> AI_MODEL_NOT_FOUND + sanitized dev log
      await assert.rejects(
        () =>
          runGeminiApplicationAnswers(baseInput, {
            apiKey: fakeKey,
            model: 'gemini-2.5-flash',
            nodeEnv: 'development',
            fetchImpl: async () => ({
              ok: false,
              status: 404,
              text: async () =>
                JSON.stringify({
                  error: {
                    code: 404,
                    status: 'NOT_FOUND',
                    message: `Model gemini-2.5-flash unavailable for key=${fakeKey} (${fakeKey})`,
                  },
                }),
            }),
          }),
        (err) => err.statusCode === 502 && err.code === 'AI_MODEL_NOT_FOUND'
      );

      assert.equal(logged.length, 1);
      const devMeta = logged[0][1];
      assert.equal(devMeta.httpStatus, 404);
      assert.equal(devMeta.providerCode, 404);
      assert.equal(devMeta.providerStatus, 'NOT_FOUND');
      assert.equal(devMeta.model, 'gemini-2.5-flash');
      assert.equal(devMeta.apiKeyConfigured, true);
      assert.equal(devMeta.message.includes(fakeKey), false);
      assert.match(devMeta.message, /\[REDACTED\]/);

      // 400 bad request -> AI_BAD_REQUEST
      await assert.rejects(
        () =>
          runGeminiApplicationAnswers(baseInput, {
            apiKey: fakeKey,
            model: 'gemini-3.5-flash-lite',
            nodeEnv: 'production', // must not log in production
            fetchImpl: async () => ({
              ok: false,
              status: 400,
              text: async () => JSON.stringify({ error: { code: 400, status: 'INVALID_ARGUMENT', message: 'Bad payload' } }),
            }),
          }),
        (err) => err.statusCode === 502 && err.code === 'AI_BAD_REQUEST'
      );
      assert.equal(logged.length, 1, 'Must not emit dev diagnostics in production');

      // 429 rate limit -> 429 AI_RATE_LIMITED
      await assert.rejects(
        () =>
          runGeminiApplicationAnswers(baseInput, {
            apiKey: fakeKey,
            model: 'gemini-3.5-flash-lite',
            nodeEnv: 'development',
            fetchImpl: async () => ({ ok: false, status: 429 }),
          }),
        (err) => err.statusCode === 429 && err.code === 'AI_RATE_LIMITED'
      );

      // 403 auth failure -> 503 AI_AUTH_FAILED
      await assert.rejects(
        () =>
          runGeminiApplicationAnswers(baseInput, {
            apiKey: fakeKey,
            model: 'gemini-3.5-flash-lite',
            nodeEnv: 'development',
            fetchImpl: async () => ({ ok: false, status: 403 }),
          }),
        (err) => err.statusCode === 503 && err.code === 'AI_AUTH_FAILED'
      );

      // 500 server error with unreadable body -> 502 AI_PROVIDER_ERROR
      await assert.rejects(
        () =>
          runGeminiApplicationAnswers(baseInput, {
            apiKey: fakeKey,
            model: 'gemini-3.5-flash-lite',
            nodeEnv: 'development',
            fetchImpl: async () => ({
              ok: false,
              status: 500,
              text: async () => {
                throw new Error('stream destroyed');
              },
            }),
          }),
        (err) => err.statusCode === 502 && err.code === 'AI_PROVIDER_ERROR'
      );

      // Timeout -> 504 AI_TIMEOUT
      await assert.rejects(
        () =>
          runGeminiApplicationAnswers(baseInput, {
            apiKey: fakeKey,
            model: 'gemini-3.5-flash-lite',
            nodeEnv: 'development',
            fetchImpl: async () => {
              const err = new Error('aborted');
              err.name = 'AbortError';
              throw err;
            },
          }),
        (err) => err.statusCode === 504 && err.code === 'AI_TIMEOUT'
      );
    } finally {
      console.error = origError;
    }
  });

  it('reads rawDescriptionExcerpt from saved JobAnalysis when inline jobDescription is omitted', async () => {
    const prevReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    let capturedContext = null;
    try {
      await generateApplicationAnswers(
        {
          userId: '507f1f77bcf86cd799439011',
          jobAnalysisId: '507f1f77bcf86cd799439099',
          questions: [{ fieldId: 'q1', label: 'Why are you a good fit?', fieldType: 'textarea' }],
          jobContext: {},
        },
        {
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                skills: { technical: ['Node.js', 'MongoDB'] },
              }),
            }),
          },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          AnalysisModel: {
            findOne: () => ({
              lean: async () => ({
                jobInfo: { jobTitle: 'Backend Engineer', companyName: 'Acme' },
                rawDescriptionExcerpt: 'Build reliable Node.js and MongoDB APIs.',
              }),
            }),
          },
          MemoryModel: {
            find: () => ({
              sort: () => ({
                limit: () => ({
                  lean: async () => [],
                }),
              }),
            }),
          },
          aiRunner: async ({ jobContext }) => {
            capturedContext = jobContext;
            return {
              provider: 'gemini',
              model: 'gemini-3.5-flash-lite',
              answers: [
                {
                  fieldId: 'q1',
                  status: 'ready',
                  answer: 'My Node.js and MongoDB experience matches this role.',
                  confidence: 0.9,
                  evidenceSources: ['profile.skills'],
                },
              ],
            };
          },
        }
      );
      assert.equal(capturedContext.jobDescription, 'Build reliable Node.js and MongoDB APIs.');
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevReadyState,
        configurable: true,
      });
    }
  });

  it('includes contact/links/languages in snapshot, accepts option-based fields, and rejects hallucinated options', () => {
    const richSnapshot = buildVerifiedCandidateSnapshot(
      {
        personal: { fullName: 'Aarav', email: 'aarav@example.com', phone: '+919876543210' },
        links: { linkedin: 'https://linkedin.com/in/aarav' },
        languages: [{ name: 'English', proficiency: 'Fluent' }],
        skills: { frameworks: ['React', 'Node.js'] },
      },
      {
        links: {
          github: 'https://github.com/aarav-resume',
          portfolio: 'https://aarav.dev',
        },
      }
    );
    assert.equal(richSnapshot.email, 'aarav@example.com');
    assert.equal(richSnapshot.phone, '+919876543210');
    assert.equal(richSnapshot.links.linkedin, 'https://linkedin.com/in/aarav');
    assert.equal(richSnapshot.links.github, 'https://github.com/aarav-resume');
    assert.equal(richSnapshot.links.portfolio, 'https://aarav.dev');
    assert.deepEqual(richSnapshot.languages, ['English (Fluent)']);

    const schemaCheck = generateApplicationAnswersSchema.safeParse({
      questions: [
        { fieldId: 'gfentry:1', label: 'Highest Degree', fieldType: 'radio-group', options: ['B.Tech', 'MCA'] },
        { fieldId: 'gfentry:2', label: 'Skills', fieldType: 'checkbox-group', options: ['React', 'Node.js', 'Rust'] },
      ],
    });
    assert.equal(schemaCheck.success, true);

    const badBatch = generateApplicationAnswersSchema.safeParse({
      questions: Array.from({ length: 26 }, (_, i) => ({ fieldId: `q${i}`, label: `Question ${i}` })),
    });
    assert.equal(badBatch.success, false);

    // Valid option passes with normalized exact option string
    const validRadio = guardApplicationAnswer({
      questionItem: { fieldId: 'gfentry:1', label: 'Highest Degree', fieldType: 'radio-group', options: ['B.Tech', 'MCA'] },
      aiAnswer: { status: ANSWER_STATUS.READY, answer: 'b.tech', confidence: 0.94, evidenceSources: ['profile.education'] },
      snapshot: richSnapshot,
    });
    assert.equal(validRadio.status, ANSWER_STATUS.READY);
    assert.equal(validRadio.answer, 'B.Tech');

    // Hallucinated option fails closed to needs_input
    const invalidRadio = guardApplicationAnswer({
      questionItem: { fieldId: 'gfentry:1', label: 'Highest Degree', fieldType: 'radio-group', options: ['B.Tech', 'MCA'] },
      aiAnswer: { status: ANSWER_STATUS.READY, answer: 'PhD', confidence: 0.95, evidenceSources: ['profile.education'] },
      snapshot: richSnapshot,
    });
    assert.equal(invalidRadio.status, ANSWER_STATUS.NEEDS_INPUT);
    assert.equal(invalidRadio.answer, '');

    // Checkbox group filters strictly to matching real options
    const cbRes = guardApplicationAnswer({
      questionItem: { fieldId: 'gfentry:2', label: 'Skills', fieldType: 'checkbox-group', options: ['React', 'Node.js', 'Rust'] },
      aiAnswer: { status: ANSWER_STATUS.READY, answer: 'React, FakeSkill, Node.js', confidence: 0.92, evidenceSources: ['profile.skills'] },
      snapshot: richSnapshot,
    });
    assert.equal(cbRes.status, ANSWER_STATUS.READY);
    assert.equal(cbRes.answer, 'React, Node.js');
  });
});
