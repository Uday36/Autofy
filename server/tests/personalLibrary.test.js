import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { deleteUserAccount, exportUserData } from '../src/services/accountService.js';
import {
  CONFIRMED_LIVE_URLS,
  INITIAL_DATASET_OWNER_EMAIL,
} from '../src/services/personalLibrarySeed.js';
import {
  __resetPersonalLibrarySeedSyncCacheForTests,
  createPersonalAnswer,
  createPersonalLibraryEntry,
  createPersonalQuestion,
  deletePersonalAnswer,
  deletePersonalLibraryEntry,
  deletePersonalQuestion,
  ensureOwnerInitialLibrarySeeded,
  getPersonalAnswerDetail,
  getPersonalLibrarySnapshot,
  getPersonalQuestionDetail,
  linkAnswerToQuestion,
  listPersonalAnswers,
  listPersonalLibraryEntries,
  listPersonalQuestions,
  retrievePersonalLibraryAnswers,
  seedInitialPersonalLibrary,
  unlinkAnswerFromQuestion,
  updatePersonalAnswer,
  updatePersonalLibraryEntry,
  updatePersonalQuestion,
} from '../src/services/personalLibraryService.js';

function withConnectedDb(fn) {
  return async () => {
    const prev = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', { value: prev, configurable: true });
    }
  };
}

function makeQuery(arr) {
  const q = {
    sort() { return q; },
    skip() { return q; },
    limit() { return q; },
    select() { return q; },
    lean: async () => (Array.isArray(arr) ? arr.map((x) => ({ ...x })) : arr ? { ...arr } : null),
    then(res, rej) { return Promise.resolve(arr).then(res, rej); },
  };
  return q;
}

function matchesFilter(doc, filter = {}) {
  for (const [k, v] of Object.entries(filter)) {
    if (k === '_id' && v && typeof v === 'object' && '$in' in v) {
      if (!v.$in.some((id) => String(id) === String(doc._id))) return false;
      continue;
    }
    if (k === '_id' && v && typeof v === 'object' && '$ne' in v) {
      if (String(doc._id) === String(v.$ne)) return false;
      continue;
    }
    if (v && typeof v === 'object' && '$in' in v) {
      if (!v.$in.some((x) => String(x) === String(doc[k]))) return false;
      continue;
    }
    if (v && typeof v === 'object' && '$regex' in v) {
      if (!new RegExp(v.$regex, v.$options || '').test(String(doc[k] || ''))) return false;
      continue;
    }
    if (String(doc[k]) !== String(v)) return false;
  }
  return true;
}

function makeInMemoryCollection() {
  const docs = [];
  let seq = 1;
  return {
    docs,
    find: (filter) => makeQuery(docs.filter((d) => matchesFilter(d, filter))),
    findOne: (filter) => {
      const hit = docs.find((d) => matchesFilter(d, filter)) || null;
      return makeQuery(hit);
    },
    countDocuments: async (filter) => docs.filter((d) => matchesFilter(d, filter)).length,
    create: async (data) => {
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        seq: seq++,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
        async save() {
          this.updatedAt = new Date();
          return this;
        },
        toObject() {
          return { ...this };
        },
      };
      docs.push(doc);
      return doc;
    },
    findOneAndDelete: (filter) => {
      const idx = docs.findIndex((d) => matchesFilter(d, filter));
      const removed = idx >= 0 ? docs.splice(idx, 1)[0] : null;
      return makeQuery(removed);
    },
    deleteMany: async (filter) => {
      let count = 0;
      for (let i = docs.length - 1; i >= 0; i -= 1) {
        if (matchesFilter(docs[i], filter)) {
          docs.splice(i, 1);
          count += 1;
        }
      }
      return { deletedCount: count };
    },
  };
}

function createLibraryModels() {
  return {
    QuestionModel: makeInMemoryCollection(),
    AnswerModel: makeInMemoryCollection(),
    LinkModel: makeInMemoryCollection(),
    UserModel: makeInMemoryCollection(),
  };
}

describe('Personal Answer Library — M:N Model, Ownership Isolation & Cleanup', () => {
  it('supports one question -> many answers and one answer -> many questions without duplicating answers', withConnectedDb(async () => {
    const models = createLibraryModels();
    const u1 = new mongoose.Types.ObjectId();

    const q1 = await createPersonalQuestion({ userId: u1, questionText: 'What is your name?', category: 'personal' }, models);
    const q2 = await createPersonalQuestion({ userId: u1, questionText: 'Candidate full name?', category: 'personal' }, models);
    const a1 = await createPersonalAnswer({ userId: u1, answerText: 'Uday Sahu', category: 'personal', priority: 10 }, models);
    const a2 = await createPersonalAnswer({ userId: u1, answerText: 'U. Sahu', category: 'personal', context: 'short', priority: 5 }, models);

    await linkAnswerToQuestion({ userId: u1, questionId: q1.id, answerId: a1.id, priority: 10 }, models);
    await linkAnswerToQuestion({ userId: u1, questionId: q1.id, answerId: a2.id, priority: 5 }, models);
    await linkAnswerToQuestion({ userId: u1, questionId: q2.id, answerId: a1.id, priority: 10 }, models);

    // Duplicate prevention
    await assert.rejects(() => createPersonalQuestion({ userId: u1, questionText: 'What is your name?' }, models), (e) => e.code === 'DUPLICATE_QUESTION');
    await assert.rejects(() => linkAnswerToQuestion({ userId: u1, questionId: q1.id, answerId: a1.id }, models), (e) => e.code === 'DUPLICATE_LINK');

    assert.equal(models.AnswerModel.docs.length, 2, 'Shared answer must stay ONE reusable record');
    const q1Detail = await getPersonalQuestionDetail({ userId: u1, questionId: q1.id }, models);
    assert.equal(q1Detail.linkedAnswers.length, 2);
    const a1Detail = await getPersonalAnswerDetail({ userId: u1, answerId: a1.id }, models);
    assert.equal(a1Detail.linkedQuestions.length, 2);

    // Unlinking keeps BOTH question and answer records
    await unlinkAnswerFromQuestion({ userId: u1, questionId: q1.id, answerId: a2.id }, models);
    assert.equal(models.AnswerModel.docs.length, 2);

    // Deleting a question removes its links and NEVER deletes linked answers
    await deletePersonalQuestion({ userId: u1, questionId: q1.id }, models);
    assert.equal(models.AnswerModel.docs.length, 2);
    assert.equal((await getPersonalAnswerDetail({ userId: u1, answerId: a1.id }, models)).linkedQuestions.length, 1);

    // Deleting an answer removes ALL remaining links referencing it
    await deletePersonalAnswer({ userId: u1, answerId: a1.id }, models);
    assert.equal(models.LinkModel.docs.length, 0);
  }));

  it('enforces strict user ownership isolation across all operations', withConnectedDb(async () => {
    const models = createLibraryModels();
    const uA = new mongoose.Types.ObjectId();
    const uB = new mongoose.Types.ObjectId();

    const qA = await createPersonalQuestion({ userId: uA, questionText: 'Portfolio URL?' }, models);
    const aA = await createPersonalAnswer({ userId: uA, answerText: 'https://private.example.com' }, models);

    await assert.rejects(() => getPersonalQuestionDetail({ userId: uB, questionId: qA.id }, models), (e) => e.statusCode === 404);
    await assert.rejects(() => getPersonalAnswerDetail({ userId: uB, answerId: aA.id }, models), (e) => e.statusCode === 404);
    await assert.rejects(() => linkAnswerToQuestion({ userId: uB, questionId: qA.id, answerId: aA.id }, models), (e) => e.statusCode === 404);
    await assert.rejects(() => deletePersonalQuestion({ userId: uB, questionId: qA.id }, models), (e) => e.statusCode === 404);
  }));

  it('seeds initial owner dataset idempotently with all 4 confirmed live URLs, unapproved Codentrixx, and refuses non-owners', withConnectedDb(async () => {
    const models = createLibraryModels();
    const ownerId = new mongoose.Types.ObjectId();
    const otherId = new mongoose.Types.ObjectId();

    // Non-owner rejected strictly with 403
    await assert.rejects(
      () => seedInitialPersonalLibrary({ userId: otherId, userEmail: 'other@example.com' }, models),
      (e) => e.statusCode === 403 && e.code === 'SEED_OWNER_MISMATCH'
    );

    const first = await seedInitialPersonalLibrary(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL },
      models
    );
    assert.ok(first.questionsCreated > 40);
    assert.ok(first.answersCreated > 30);
    assert.ok(first.linksCreated > 50);

    // Re-running seed creates zero duplicates!
    const second = await seedInitialPersonalLibrary(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL },
      models
    );
    assert.equal(second.questionsCreated, 0);
    assert.equal(second.answersCreated, 0);
    assert.equal(second.linksCreated, 0);

    // Verify all 4 confirmed live URLs exist verbatim as approved & active
    const allTexts = models.AnswerModel.docs.map((a) => a.answerText);
    assert.ok(allTexts.includes(CONFIRMED_LIVE_URLS.portfolio));
    assert.ok(allTexts.includes(CONFIRMED_LIVE_URLS.reffto));
    assert.ok(allTexts.includes(CONFIRMED_LIVE_URLS.settleUp));
    assert.ok(allTexts.includes(CONFIRMED_LIVE_URLS.iraya));

    // Verify Codentrixx is confirmed PREVIOUS employment (never current!) and
    // Current employment status truthfully returns "Currently seeking new opportunities."
    const empHit = await retrievePersonalLibraryAnswers(
      { userId: ownerId, questionText: 'Current employment status?' },
      models
    );
    assert.equal(empHit.matches[0]?.answer.answerText, 'Currently seeking new opportunities.');
    const prevHit = await retrievePersonalLibraryAnswers(
      { userId: ownerId, questionText: 'Previous company' },
      models
    );
    assert.equal(prevHit.matches[0]?.answer.answerText, 'Codentrixx Innovation Solutions Pvt. Ltd.');
    const vexaroUrl = models.AnswerModel.docs.find((a) => a.key === 'project_vexaro_url_unavailable');
    assert.ok(vexaroUrl);
    assert.equal(vexaroUrl.approved, false);
    assert.equal(vexaroUrl.active, false);

    // Exact retrieval works for confirmed Portfolio URL
    const portHit = await retrievePersonalLibraryAnswers(
      { userId: ownerId, questionText: 'Portfolio URL?' },
      models
    );
    assert.equal(portHit.matches[0]?.answer.answerText, CONFIRMED_LIVE_URLS.portfolio);

    // Account export includes library, permanent deletion clears all 3 collections
    const userObj = { _id: ownerId, email: INITIAL_DATASET_OWNER_EMAIL };
    const exported = await exportUserData(
      { userId: ownerId },
      {
        UserModel: { findById: () => makeQuery(userObj) },
        ProfileModel: { findOne: () => makeQuery(null) },
        ResumeModel: { findOne: () => makeQuery(null) },
        AnalysisModel: { find: () => makeQuery([]) },
        OptimizedModel: { find: () => makeQuery([]) },
        CoverLetterModel: { find: () => makeQuery([]) },
        AnswerMemoryModel: { find: () => makeQuery([]) },
        PersonalQuestionModel: models.QuestionModel,
        PersonalAnswerModel: models.AnswerModel,
        QuestionAnswerLinkModel: models.LinkModel,
        AutomationTaskModel: { find: () => makeQuery([]) },
      }
    );
    assert.ok(exported.personalAnswerLibrary.questions.length > 40);

    await deleteUserAccount(
      { userId: ownerId },
      {
        UserModel: { findById: () => makeQuery(userObj), deleteOne: async () => ({}) },
        SessionModel: { deleteMany: async () => ({}) },
        OtpModel: { deleteMany: async () => ({}) },
        ProfileModel: { deleteMany: async () => ({}) },
        ResumeModel: { findOne: () => makeQuery(null), deleteMany: async () => ({}) },
        AnalysisModel: { deleteMany: async () => ({}) },
        OptimizedModel: { deleteMany: async () => ({}) },
        CoverLetterModel: { deleteMany: async () => ({}) },
        AnswerMemoryModel: { deleteMany: async () => ({}) },
        PersonalQuestionModel: models.QuestionModel,
        PersonalAnswerModel: models.AnswerModel,
        QuestionAnswerLinkModel: models.LinkModel,
        AutomationTaskModel: { deleteMany: async () => ({}) },
        EmailSendRecordModel: { deleteMany: async () => ({}) },
        deleteFile: async () => {},
      }
    );
    assert.equal(models.QuestionModel.docs.length, 0);
    assert.equal(models.AnswerModel.docs.length, 0);
    assert.equal(models.LinkModel.docs.length, 0);
  }));

  it('auto-seeds strictly once on concurrent first load for owner only, preserves manual edits on re-seed, and never seeds other users', withConnectedDb(async () => {
    const models = createLibraryModels();
    const ownerId = new mongoose.Types.ObjectId();
    const otherId = new mongoose.Types.ObjectId();

    // Non-owner remains empty (NEVER receives owner dataset)
    const otherQ = await listPersonalQuestions({ userId: otherId, userEmail: 'udaysahuji1212ji@gmail.com' }, models);
    assert.equal(otherQ.items.length, 0);
    assert.equal(models.QuestionModel.docs.length, 0);

    // Concurrent initial loads for owner must seed EXACTLY ONCE with zero duplicates
    const [qList, aList, snap] = await Promise.all([
      listPersonalQuestions({ userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL, limit: 100 }, models),
      listPersonalAnswers({ userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL, limit: 100 }, models),
      getPersonalLibrarySnapshot({ userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL }, models),
    ]);
    assert.ok(qList.total > 40);
    assert.ok(aList.total > 30);
    assert.ok(snap.questions.length > 40);
    const countAfterFirst = models.AnswerModel.docs.length;

    // Manually edit the owner's portfolio answer text, then re-run seedInitialPersonalLibrary
    const portDoc = models.AnswerModel.docs.find((a) => a.key === 'portfolio_url');
    assert.ok(portDoc);
    await updatePersonalAnswer(
      { userId: ownerId, answerId: portDoc._id, patch: { answerText: 'https://custom-edited.example.com/' } },
      models
    );

    const reseed = await seedInitialPersonalLibrary(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL },
      models
    );
    assert.equal(reseed.answersCreated, 0, 'Must NOT duplicate a manually edited seeded answer');
    assert.equal(models.AnswerModel.docs.length, countAfterFirst);
    assert.equal(
      models.AnswerModel.docs.find((a) => a.key === 'portfolio_url').answerText,
      'https://custom-edited.example.com/'
    );
  }));

  it('supports clean two-field Question/Answer entries with copy-on-write edits and safe cleanup', withConnectedDb(async () => {
    const models = createLibraryModels();
    const ownerId = new mongoose.Types.ObjectId();

    const list = await listPersonalLibraryEntries(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL, limit: 1000 },
      models
    );
    assert.ok(list.total >= 250, `Expected >= 250 Question-Answer records, got ${list.total}`);
    const sample = list.items[0];
    assert.ok(sample.question && sample.answer);
    assert.equal('category' in sample, false);
    assert.equal('description' in sample, false);

    // Edit one question sharing an answer -> copy-on-write preserves all sibling questions!
    const genderEntries = list.items.filter((e) => e.answer === 'Male');
    assert.ok(genderEntries.length >= 4);
    const edited = await updatePersonalLibraryEntry(
      {
        userId: ownerId,
        questionId: genderEntries[0].id,
        question: genderEntries[0].question,
        answer: 'Prefer not to say',
      },
      models
    );
    assert.equal(edited.answer, 'Prefer not to say');
    const afterList = await listPersonalLibraryEntries(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL, limit: 1000 },
      models
    );
    const siblingUnchanged = afterList.items.find((e) => e.id === genderEntries[1].id);
    assert.equal(siblingUnchanged.answer, 'Male');

    // Add & delete custom two-field entry
    const created = await createPersonalLibraryEntry(
      { userId: ownerId, question: 'Favorite coding editor', answer: 'VS Code' },
      models
    );
    assert.equal(created.question, 'Favorite coding editor');
    assert.equal(created.answer, 'VS Code');
    await deletePersonalLibraryEntry({ userId: ownerId, questionId: created.id }, models);
    const afterDelete = await listPersonalLibraryEntries(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL, q: 'Favorite coding editor' },
      models
    );
    assert.equal(afterDelete.total, 0);
  }));

  it('uses bulk insertMany, recovers from 11000 races, and retries cleanly after partial non-11000 failure', withConnectedDb(async () => {
    __resetPersonalLibrarySeedSyncCacheForTests();
    const ownerId = new mongoose.Types.ObjectId();

    const makeBulkModel = ({ failOnceError = null, simulateDupRace = false } = {}) => {
      const base = makeInMemoryCollection();
      let findCalls = 0;
      let insertManyCalls = 0;
      let failedOnce = false;
      let racedOnce = false;
      return {
        ...base,
        getStats: () => ({ findCalls, insertManyCalls }),
        find(filter) {
          findCalls += 1;
          return base.find(filter);
        },
        async insertMany(batch) {
          insertManyCalls += 1;
          if (failOnceError && !failedOnce) {
            failedOnce = true;
            throw failOnceError;
          }
          if (simulateDupRace && !racedOnce) {
            racedOnce = true;
            const created = [];
            for (const item of batch) created.push(await base.create(item));
            const err = new Error('E11000 duplicate key error collection');
            err.name = 'MongoBulkWriteError';
            err.writeErrors = [{ code: 11000 }];
            err.insertedDocs = created.slice(0, -1);
            throw err;
          }
          const out = [];
          for (const item of batch) out.push(await base.create(item));
          return out;
        },
      };
    };

    const models = {
      QuestionModel: makeBulkModel({ simulateDupRace: true }),
      AnswerModel: makeBulkModel(),
      LinkModel: makeBulkModel({ failOnceError: Object.assign(new Error('transient write error'), { code: 91 }) }),
      UserModel: makeInMemoryCollection(),
    };

    // Preserve a pre-existing custom question & edited answer
    await models.QuestionModel.create({
      userId: ownerId,
      questionText: 'My custom question',
      normalizedQuestion: 'my custom question',
      category: 'general',
      active: true,
    });

    // First attempt fails on LinkModel -> must throw and NOT mark version synced
    await assert.rejects(
      () => ensureOwnerInitialLibrarySeeded({ userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL }, models),
      /transient write error/
    );
    const answersCountAfterFail = models.AnswerModel.docs.length;
    const questionsCountAfterFail = models.QuestionModel.docs.length;
    assert.ok(answersCountAfterFail >= 111);
    assert.ok(questionsCountAfterFail >= 568);
    assert.equal(models.LinkModel.docs.length, 0);

    // Retry must succeed without duplicating answers or questions, and preserve custom entry!
    const retryRes = await ensureOwnerInitialLibrarySeeded(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL },
      models
    );
    assert.equal(retryRes.answersCreated, 0);
    assert.equal(retryRes.questionsCreated, 0);
    assert.ok(retryRes.linksCreated >= 580);
    assert.equal(models.AnswerModel.docs.length, answersCountAfterFail);
    assert.equal(models.QuestionModel.docs.length, questionsCountAfterFail);
    assert.ok(models.QuestionModel.docs.some((q) => q.questionText === 'My custom question'));

    // Subsequent call must short-circuit via synced version cache (0 extra insertMany calls!)
    const prevLinksInsertCalls = models.LinkModel.getStats().insertManyCalls;
    const thirdRes = await ensureOwnerInitialLibrarySeeded(
      { userId: ownerId, userEmail: INITIAL_DATASET_OWNER_EMAIL },
      models
    );
    assert.equal(thirdRes.alreadySynced, true);
    assert.equal(models.LinkModel.getStats().insertManyCalls, prevLinksInsertCalls);
  }));
});

describe('Personal Answer Library Routes — Authentication Guards', () => {
  it('returns 401 on every Personal Answer Library endpoint without auth', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const checks = [
        ['GET', '/api/personal-library/entries'],
        ['POST', '/api/personal-library/entries'],
        ['GET', '/api/personal-library/questions'],
        ['POST', '/api/personal-library/questions'],
        ['GET', '/api/personal-library/answers'],
        ['POST', '/api/personal-library/answers'],
        ['POST', '/api/personal-library/links'],
        ['POST', '/api/personal-library/retrieve'],
        ['GET', '/api/personal-library/snapshot'],
        ['POST', '/api/personal-library/seed-initial'],
      ];
      for (const [method, url] of checks) {
        const res = await fetch(`${base}${url}`, { method });
        assert.equal(res.status, 401, `Expected 401 for ${method} ${url}, got ${res.status}`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
