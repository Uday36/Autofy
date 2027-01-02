import mongoose from 'mongoose';
import {
  PersonalAnswer,
  toPublicPersonalAnswer,
} from '../models/PersonalAnswer.js';
import {
  PersonalQuestion,
  toPublicPersonalQuestion,
} from '../models/PersonalQuestion.js';
import {
  QuestionAnswerLink,
  toPublicQuestionAnswerLink,
} from '../models/QuestionAnswerLink.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/appError.js';
import {
  INITIAL_DATASET_OWNER_EMAIL,
  INITIAL_LIBRARY_ENTRIES,
  SEED_DATASET_VERSION,
} from './personalLibrarySeed.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'this', 'that', 'are', 'our', 'about',
  'what', 'why', 'how', 'please', 'enter', 'provide', 'share', 'write', 'select',
  'choose', 'give', 'have', 'from', 'into', 'would', 'will', 'can', 'does', 'here',
  'tell', 'describe', 'explain', 'list',
]);

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

export function normalizeLibraryText(raw = '') {
  return String(raw || '')
    .toLowerCase()
    .replace(/[_/\\]+/g, ' ')
    .replace(/[^a-z0-9.+#\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text = '') {
  return new Set(
    normalizeLibraryText(text)
      .split(' ')
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
  );
}

export function computeQuestionSimilarity(queryText = '', targetText = '') {
  const qNorm = normalizeLibraryText(queryText);
  const tNorm = normalizeLibraryText(targetText);
  if (!qNorm || !tNorm) return 0;
  if (qNorm === tNorm) return 1;
  if (qNorm.includes(tNorm) || tNorm.includes(qNorm)) {
    const ratio = Math.min(qNorm.length, tNorm.length) / Math.max(qNorm.length, tNorm.length);
    return Math.max(0.76, ratio);
  }
  const setA = tokenize(qNorm);
  const setB = tokenize(tNorm);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const tok of setA) {
    if (setB.has(tok)) inter += 1;
  }
  if (inter === 0) return 0;
  return inter / (setA.size + setB.size - inter);
}

/**
 * Runs multi-document mutations inside a MongoDB transaction when supported (Atlas/replica set),
 * falling back cleanly to sequential writes on standalone MongoDB or unit-test mocks.
 */
async function withOptionalTransaction(work) {
  let session = null;
  try {
    if (mongoose.connection.db && typeof mongoose.startSession === 'function') {
      session = await mongoose.startSession();
      let result;
      try {
        await session.withTransaction(async () => {
          result = await work(session);
        });
        return result;
      } catch (txErr) {
        const msg = String(txErr?.message || '');
        if (/replica set|transaction|not supported|IllegalOperation/i.test(msg)) {
          return await work(null);
        }
        throw txErr;
      }
    }
    return await work(null);
  } finally {
    if (session && typeof session.endSession === 'function') {
      await session.endSession().catch(() => {});
    }
  }
}

function defaultModels(overrides = {}) {
  return {
    QuestionModel: overrides.QuestionModel || PersonalQuestion,
    AnswerModel: overrides.AnswerModel || PersonalAnswer,
    LinkModel: overrides.LinkModel || QuestionAnswerLink,
    UserModel: overrides.UserModel || User,
  };
}

function sessionOpt(session) {
  return session ? { session } : {};
}

// ---------- QUESTIONS ----------

export async function createPersonalQuestion(
  { userId, questionText, category = 'general', description = '', active = true },
  models = {}
) {
  assertDatabaseConnected();
  const { QuestionModel } = defaultModels(models);
  const cleanQ = String(questionText || '').trim();
  const normalizedQuestion = normalizeLibraryText(cleanQ);
  if (!cleanQ || !normalizedQuestion) {
    throw new AppError(400, 'Question text is required.', { code: 'VALIDATION_ERROR' });
  }

  const existing = await QuestionModel.findOne({ userId, normalizedQuestion }).lean();
  if (existing) {
    throw new AppError(409, 'This question already exists in your Personal Answer Library.', {
      code: 'DUPLICATE_QUESTION',
    });
  }

  const created = await QuestionModel.create({
    userId,
    questionText: cleanQ,
    normalizedQuestion,
    category: String(category || 'general').trim(),
    description: String(description || '').trim(),
    active: Boolean(active),
  });
  return toPublicPersonalQuestion(created, { linkedAnswerCount: 0 });
}

export async function listPersonalQuestions(
  { userId, userEmail = '', q = '', category = '', page = 1, limit = 50, includeInactive = false },
  models = {}
) {
  assertDatabaseConnected();
  await ensureOwnerInitialLibrarySeeded({ userId, userEmail }, models);
  const { QuestionModel, LinkModel } = defaultModels(models);
  const filter = { userId };
  if (!includeInactive) filter.active = true;
  if (category && category !== 'all') filter.category = String(category).trim();
  if (q && String(q).trim()) {
    const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.questionText = { $regex: escaped, $options: 'i' };
  }

  const safeLimit = Math.min(1000, Math.max(1, Number(limit) || 50));
  const safePage = Math.max(1, Number(page) || 1);
  const skip = (safePage - 1) * safeLimit;

  const [docs, total] = await Promise.all([
    QuestionModel.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(safeLimit).lean(),
    QuestionModel.countDocuments(filter),
  ]);

  const qIds = docs.map((d) => d._id);
  const linkCounts = new Map();
  if (qIds.length > 0) {
    const links = await LinkModel.find({ userId, questionId: { $in: qIds } }).lean();
    for (const l of links) {
      const k = String(l.questionId);
      linkCounts.set(k, (linkCounts.get(k) || 0) + 1);
    }
  }

  return {
    items: docs.map((d) =>
      toPublicPersonalQuestion(d, { linkedAnswerCount: linkCounts.get(String(d._id)) || 0 })
    ),
    page: safePage,
    limit: safeLimit,
    total,
    hasMore: skip + docs.length < total,
  };
}

export async function getPersonalQuestionDetail({ userId, questionId }, models = {}) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);
  const qDoc = await QuestionModel.findOne({ _id: questionId, userId }).lean();
  if (!qDoc) {
    throw new AppError(404, 'Question not found.', { code: 'QUESTION_NOT_FOUND' });
  }

  const links = await LinkModel.find({ userId, questionId: qDoc._id }).sort({ priority: -1 }).lean();
  const ansIds = links.map((l) => l.answerId);
  const answers = ansIds.length > 0
    ? await AnswerModel.find({ userId, _id: { $in: ansIds } }).lean()
    : [];
  const answerMap = new Map(answers.map((a) => [String(a._id), a]));

  const linkedAnswers = links
    .map((link) => {
      const a = answerMap.get(String(link.answerId));
      if (!a) return null;
      return {
        ...toPublicPersonalAnswer(a),
        link: toPublicQuestionAnswerLink(link),
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b.link.priority - a.link.priority) || (b.priority - a.priority));

  return toPublicPersonalQuestion(qDoc, {
    linkedAnswerCount: linkedAnswers.length,
    linkedAnswers,
  });
}

export async function updatePersonalQuestion({ userId, questionId, patch }, models = {}) {
  assertDatabaseConnected();
  const { QuestionModel } = defaultModels(models);
  const doc = await QuestionModel.findOne({ _id: questionId, userId });
  if (!doc) {
    throw new AppError(404, 'Question not found.', { code: 'QUESTION_NOT_FOUND' });
  }

  if (patch.questionText !== undefined) {
    const cleanQ = String(patch.questionText).trim();
    const norm = normalizeLibraryText(cleanQ);
    const dup = await QuestionModel.findOne({
      userId,
      normalizedQuestion: norm,
      _id: { $ne: doc._id },
    }).lean();
    if (dup) {
      throw new AppError(409, 'Another question with the same text already exists.', {
        code: 'DUPLICATE_QUESTION',
      });
    }
    doc.questionText = cleanQ;
    doc.normalizedQuestion = norm;
  }
  if (patch.category !== undefined) doc.category = String(patch.category).trim();
  if (patch.description !== undefined) doc.description = String(patch.description).trim();
  if (patch.active !== undefined) doc.active = Boolean(patch.active);

  await doc.save();
  return toPublicPersonalQuestion(doc);
}

/**
 * Deletes a question and its relationships WITHOUT deleting any linked PersonalAnswer records.
 */
export async function deletePersonalQuestion({ userId, questionId }, models = {}) {
  assertDatabaseConnected();
  const { QuestionModel, LinkModel } = defaultModels(models);

  const deleted = await withOptionalTransaction(async (session) => {
    const opts = sessionOpt(session);
    const removed = await QuestionModel.findOneAndDelete({ _id: questionId, userId }, opts);
    if (!removed) return null;
    await LinkModel.deleteMany({ userId, questionId: removed._id }, opts);
    return removed;
  });

  if (!deleted) {
    throw new AppError(404, 'Question not found.', { code: 'QUESTION_NOT_FOUND' });
  }
  return { deleted: true, id: String(questionId) };
}

// ---------- ANSWERS ----------

export async function createPersonalAnswer(
  {
    userId,
    answerText,
    category = 'general',
    answerType = 'text',
    context = '',
    applicableRoles = [],
    applicableIndustries = [],
    priority = 5,
    approved = true,
    active = true,
    notes = '',
    key = '',
  },
  models = {}
) {
  assertDatabaseConnected();
  const { AnswerModel } = defaultModels(models);
  const cleanA = String(answerText || '').trim();
  const normalizedAnswer = normalizeLibraryText(cleanA);
  if (!cleanA) {
    throw new AppError(400, 'Answer text is required.', { code: 'VALIDATION_ERROR' });
  }

  const cleanCat = String(category || 'general').trim();
  const cleanCtx = String(context || '').trim();
  const existing = await AnswerModel.findOne({
    userId,
    normalizedAnswer,
    category: cleanCat,
    context: cleanCtx,
  }).lean();
  if (existing) {
    throw new AppError(409, 'An identical answer with the same category and context already exists.', {
      code: 'DUPLICATE_ANSWER',
    });
  }

  const created = await AnswerModel.create({
    userId,
    answerText: cleanA,
    normalizedAnswer,
    category: cleanCat,
    answerType: answerType || 'text',
    context: cleanCtx,
    applicableRoles: Array.isArray(applicableRoles) ? applicableRoles : [],
    applicableIndustries: Array.isArray(applicableIndustries) ? applicableIndustries : [],
    priority: Number(priority ?? 5),
    approved: Boolean(approved),
    active: Boolean(active),
    notes: String(notes || '').trim(),
    key: String(key || '').trim(),
  });
  return toPublicPersonalAnswer(created, { linkedQuestionCount: 0 });
}

export async function listPersonalAnswers(
  { userId, userEmail = '', q = '', category = '', answerType = '', page = 1, limit = 50, includeInactive = false, includeUnapproved = true },
  models = {}
) {
  assertDatabaseConnected();
  await ensureOwnerInitialLibrarySeeded({ userId, userEmail }, models);
  const { AnswerModel, LinkModel } = defaultModels(models);
  const filter = { userId };
  if (!includeInactive) filter.active = true;
  if (!includeUnapproved) filter.approved = true;
  if (category && category !== 'all') filter.category = String(category).trim();
  if (answerType && answerType !== 'all') filter.answerType = String(answerType).trim();
  if (q && String(q).trim()) {
    const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.answerText = { $regex: escaped, $options: 'i' };
  }

  const safeLimit = Math.min(1000, Math.max(1, Number(limit) || 50));
  const safePage = Math.max(1, Number(page) || 1);
  const skip = (safePage - 1) * safeLimit;

  const [docs, total] = await Promise.all([
    AnswerModel.find(filter).sort({ priority: -1, updatedAt: -1 }).skip(skip).limit(safeLimit).lean(),
    AnswerModel.countDocuments(filter),
  ]);

  const ansIds = docs.map((d) => d._id);
  const linkCounts = new Map();
  if (ansIds.length > 0) {
    const links = await LinkModel.find({ userId, answerId: { $in: ansIds } }).lean();
    for (const l of links) {
      const k = String(l.answerId);
      linkCounts.set(k, (linkCounts.get(k) || 0) + 1);
    }
  }

  return {
    items: docs.map((d) =>
      toPublicPersonalAnswer(d, { linkedQuestionCount: linkCounts.get(String(d._id)) || 0 })
    ),
    page: safePage,
    limit: safeLimit,
    total,
    hasMore: skip + docs.length < total,
  };
}

export async function getPersonalAnswerDetail({ userId, answerId }, models = {}) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);
  const aDoc = await AnswerModel.findOne({ _id: answerId, userId }).lean();
  if (!aDoc) {
    throw new AppError(404, 'Answer not found.', { code: 'ANSWER_NOT_FOUND' });
  }

  const links = await LinkModel.find({ userId, answerId: aDoc._id }).sort({ priority: -1 }).lean();
  const qIds = links.map((l) => l.questionId);
  const questions = qIds.length > 0
    ? await QuestionModel.find({ userId, _id: { $in: qIds } }).lean()
    : [];
  const qMap = new Map(questions.map((q) => [String(q._id), q]));

  const linkedQuestions = links
    .map((link) => {
      const q = qMap.get(String(link.questionId));
      if (!q) return null;
      return {
        ...toPublicPersonalQuestion(q),
        link: toPublicQuestionAnswerLink(link),
      };
    })
    .filter(Boolean);

  return toPublicPersonalAnswer(aDoc, {
    linkedQuestionCount: linkedQuestions.length,
    linkedQuestions,
  });
}

export async function updatePersonalAnswer({ userId, answerId, patch }, models = {}) {
  assertDatabaseConnected();
  const { AnswerModel } = defaultModels(models);
  const doc = await AnswerModel.findOne({ _id: answerId, userId });
  if (!doc) {
    throw new AppError(404, 'Answer not found.', { code: 'ANSWER_NOT_FOUND' });
  }

  if (patch.answerText !== undefined) {
    const cleanA = String(patch.answerText).trim();
    doc.answerText = cleanA;
    doc.normalizedAnswer = normalizeLibraryText(cleanA);
  }
  if (patch.category !== undefined) doc.category = String(patch.category).trim();
  if (patch.answerType !== undefined) doc.answerType = patch.answerType;
  if (patch.context !== undefined) doc.context = String(patch.context).trim();
  if (patch.applicableRoles !== undefined) doc.applicableRoles = patch.applicableRoles;
  if (patch.applicableIndustries !== undefined) doc.applicableIndustries = patch.applicableIndustries;
  if (patch.priority !== undefined) doc.priority = Number(patch.priority);
  if (patch.approved !== undefined) doc.approved = Boolean(patch.approved);
  if (patch.active !== undefined) doc.active = Boolean(patch.active);
  if (patch.notes !== undefined) doc.notes = String(patch.notes).trim();

  await doc.save();
  return toPublicPersonalAnswer(doc);
}

/**
 * Deletes an answer and removes ALL QuestionAnswerLink relationships referencing it.
 */
export async function deletePersonalAnswer({ userId, answerId }, models = {}) {
  assertDatabaseConnected();
  const { AnswerModel, LinkModel } = defaultModels(models);

  const deleted = await withOptionalTransaction(async (session) => {
    const opts = sessionOpt(session);
    const removed = await AnswerModel.findOneAndDelete({ _id: answerId, userId }, opts);
    if (!removed) return null;
    await LinkModel.deleteMany({ userId, answerId: removed._id }, opts);
    return removed;
  });

  if (!deleted) {
    throw new AppError(404, 'Answer not found.', { code: 'ANSWER_NOT_FOUND' });
  }
  return { deleted: true, id: String(answerId) };
}

// ---------- RELATIONSHIPS (M:N) ----------

export async function linkAnswerToQuestion(
  { userId, questionId, answerId, priority = 5, contextOverride = '' },
  models = {}
) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);

  const [qDoc, aDoc] = await Promise.all([
    QuestionModel.findOne({ _id: questionId, userId }).lean(),
    AnswerModel.findOne({ _id: answerId, userId }).lean(),
  ]);
  if (!qDoc) throw new AppError(404, 'Question not found.', { code: 'QUESTION_NOT_FOUND' });
  if (!aDoc) throw new AppError(404, 'Answer not found.', { code: 'ANSWER_NOT_FOUND' });

  const existing = await LinkModel.findOne({ userId, questionId, answerId }).lean();
  if (existing) {
    throw new AppError(409, 'This answer is already linked to that question.', {
      code: 'DUPLICATE_LINK',
    });
  }

  const created = await LinkModel.create({
    userId,
    questionId,
    answerId,
    priority: Number(priority ?? 5),
    contextOverride: String(contextOverride || '').trim(),
  });
  return toPublicQuestionAnswerLink(created);
}

export async function updateQuestionAnswerLink(
  { userId, linkId, patch },
  models = {}
) {
  assertDatabaseConnected();
  const { LinkModel } = defaultModels(models);
  const doc = await LinkModel.findOne({ _id: linkId, userId });
  if (!doc) throw new AppError(404, 'Link not found.', { code: 'LINK_NOT_FOUND' });
  if (patch.priority !== undefined) doc.priority = Number(patch.priority);
  if (patch.contextOverride !== undefined) doc.contextOverride = String(patch.contextOverride).trim();
  await doc.save();
  return toPublicQuestionAnswerLink(doc);
}

/**
 * Unlinks an answer from a question without deleting either record.
 */
export async function unlinkAnswerFromQuestion({ userId, questionId, answerId }, models = {}) {
  assertDatabaseConnected();
  const { LinkModel } = defaultModels(models);
  const deleted = await LinkModel.findOneAndDelete({ userId, questionId, answerId }).lean();
  if (!deleted) {
    throw new AppError(404, 'Relationship not found.', { code: 'LINK_NOT_FOUND' });
  }
  return { unlinked: true, questionId: String(questionId), answerId: String(answerId) };
}

// ---------- AI RETRIEVAL ----------

/**
 * Retrieves relevant approved, active Personal Answer Library entries for a detected
 * application question using exact normalized matching + semantic token similarity.
 * Scores candidates by match strength, link priority, answer priority, and role/industry match.
 */
export async function retrievePersonalLibraryAnswers(
  { userId, questionText, role = '', industry = '', limit = 8 },
  models = {}
) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);
  const cleanQ = String(questionText || '').trim();
  if (!cleanQ) return { query: '', matches: [] };

  const [questions, answers, links] = await Promise.all([
    QuestionModel.find({ userId, active: true }).lean(),
    AnswerModel.find({ userId, active: true, approved: true }).lean(),
    LinkModel.find({ userId }).lean(),
  ]);

  const answerMap = new Map(answers.map((a) => [String(a._id), a]));
  const linksByQuestion = new Map();
  for (const link of links) {
    const qk = String(link.questionId);
    if (!linksByQuestion.has(qk)) linksByQuestion.set(qk, []);
    linksByQuestion.get(qk).push(link);
  }

  const roleLower = String(role || '').toLowerCase().trim();
  const indLower = String(industry || '').toLowerCase().trim();

  const scoredQuestions = [];
  for (const qDoc of questions) {
    const sim = computeQuestionSimilarity(cleanQ, qDoc.questionText);
    if (sim >= 0.35) {
      scoredQuestions.push({ question: qDoc, similarity: sim });
    }
  }
  scoredQuestions.sort((a, b) => b.similarity - a.similarity);

  const byAnswerId = new Map();
  for (const { question, similarity } of scoredQuestions.slice(0, 10)) {
    const qLinks = linksByQuestion.get(String(question._id)) || [];
    for (const link of qLinks) {
      const aDoc = answerMap.get(String(link.answerId));
      if (!aDoc) continue;

      let contextBoost = 0;
      if (roleLower && Array.isArray(aDoc.applicableRoles)) {
        if (aDoc.applicableRoles.some((r) => roleLower.includes(String(r).toLowerCase()))) {
          contextBoost += 0.12;
        }
      }
      if (indLower && Array.isArray(aDoc.applicableIndustries)) {
        if (aDoc.applicableIndustries.some((i) => indLower.includes(String(i).toLowerCase()))) {
          contextBoost += 0.08;
        }
      }

      const rankScore =
        similarity * 100 +
        contextBoost * 100 +
        Number(link.priority || 5) * 0.6 +
        Number(aDoc.priority || 5) * 0.3;

      const prev = byAnswerId.get(String(aDoc._id));
      if (!prev || rankScore > prev.rankScore) {
        byAnswerId.set(String(aDoc._id), {
          answer: toPublicPersonalAnswer(aDoc),
          matchedQuestion: toPublicPersonalQuestion(question),
          matchType: similarity === 1 ? 'exact' : similarity >= 0.75 ? 'high_semantic' : 'semantic',
          similarity: Number(similarity.toFixed(3)),
          effectiveContext: link.contextOverride || aDoc.context || '',
          linkPriority: Number(link.priority || 5),
          rankScore: Number(rankScore.toFixed(2)),
        });
      }
    }
  }

  const matches = Array.from(byAnswerId.values())
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, Math.min(20, Math.max(1, Number(limit) || 8)));

  return { query: cleanQ, matches };
}

/**
 * Loads a compact full snapshot of approved, active questions, answers, and links
 * for fast client-side deterministic resolution across Fill Application, Auto Apply,
 * and Tailor & Apply (never blocks filling if empty or unavailable).
 */
export async function getPersonalLibrarySnapshot({ userId, userEmail = '' }, models = {}) {
  assertDatabaseConnected();
  await ensureOwnerInitialLibrarySeeded({ userId, userEmail }, models);
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);
  const [questions, answers, links] = await Promise.all([
    QuestionModel.find({ userId, active: true }).lean(),
    AnswerModel.find({ userId, active: true, approved: true }).lean(),
    LinkModel.find({ userId }).lean(),
  ]);

  return {
    questions: questions.map((q) => toPublicPersonalQuestion(q)),
    answers: answers.map((a) => toPublicPersonalAnswer(a)),
    links: links.map((l) => toPublicQuestionAnswerLink(l)),
  };
}

// ---------- SIMPLE TWO-FIELD ENTRIES (Question + Answer) ----------

/**
 * Lists clean two-field `{ id, question, answer, answerId, updatedAt }` pairs for the
 * simplified Personal Answer Library UI. Preserves the underlying MongoDB collections
 * non-destructively while presenting one independent Question -> Answer record per row.
 */
export async function listPersonalLibraryEntries(
  { userId, userEmail = '', q = '', page = 1, limit = 500 },
  models = {}
) {
  assertDatabaseConnected();
  await ensureOwnerInitialLibrarySeeded({ userId, userEmail }, models);
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);

  const [questions, answers, links] = await Promise.all([
    QuestionModel.find({ userId, active: true }).sort({ updatedAt: -1 }).lean(),
    AnswerModel.find({ userId, active: true, approved: true }).lean(),
    LinkModel.find({ userId }).lean(),
  ]);

  const answerById = new Map(answers.map((a) => [String(a._id), a]));
  const bestLinkByQ = new Map();
  for (const l of links) {
    const a = answerById.get(String(l.answerId));
    if (!a) continue;
    const qk = String(l.questionId);
    const prev = bestLinkByQ.get(qk);
    const score = Number(l.priority || 0) * 100 + Number(a.priority || 0);
    if (!prev || score > prev.score) {
      bestLinkByQ.set(qk, { answer: a, score });
    }
  }

  const needle = String(q || '').trim().toLowerCase();
  const entries = [];
  for (const qDoc of questions) {
    const best = bestLinkByQ.get(String(qDoc._id));
    if (!best?.answer) continue;
    const questionText = String(qDoc.questionText || '').trim();
    const answerText = String(best.answer.answerText || '').trim();
    if (!questionText || !answerText) continue;
    if (
      needle &&
      !questionText.toLowerCase().includes(needle) &&
      !answerText.toLowerCase().includes(needle)
    ) {
      continue;
    }
    entries.push({
      id: String(qDoc._id),
      question: questionText,
      answer: answerText,
      answerId: String(best.answer._id),
      updatedAt: qDoc.updatedAt ? new Date(qDoc.updatedAt).toISOString() : null,
    });
  }

  const total = entries.length;
  const safeLimit = Math.min(1000, Math.max(1, Number(limit) || 500));
  const safePage = Math.max(1, Number(page) || 1);
  const skip = (safePage - 1) * safeLimit;
  const items = entries.slice(skip, skip + safeLimit);

  return {
    items,
    page: safePage,
    limit: safeLimit,
    total,
    hasMore: skip + items.length < total,
  };
}

/**
 * Creates a clean independent 1:1 Question -> Answer record.
 */
export async function createPersonalLibraryEntry(
  { userId, question, answer },
  models = {}
) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);
  const cleanQ = String(question || '').trim();
  const cleanA = String(answer || '').trim();
  const normalizedQuestion = normalizeLibraryText(cleanQ);
  const normalizedAnswer = normalizeLibraryText(cleanA);
  if (!cleanQ || !normalizedQuestion) {
    throw new AppError(400, 'Question is required.', { code: 'VALIDATION_ERROR' });
  }
  if (!cleanA) {
    throw new AppError(400, 'Answer is required.', { code: 'VALIDATION_ERROR' });
  }

  const existingQ = await QuestionModel.findOne({ userId, normalizedQuestion }).lean();
  if (existingQ) {
    throw new AppError(409, 'This question already exists in your Personal Answer Library.', {
      code: 'DUPLICATE_QUESTION',
    });
  }

  const qDoc = await QuestionModel.create({
    userId,
    questionText: cleanQ,
    normalizedQuestion,
    category: 'general',
    description: '',
    active: true,
  });

  const aDoc = await AnswerModel.create({
    userId,
    answerText: cleanA,
    normalizedAnswer,
    category: 'general',
    answerType: 'text',
    context: `entry_${String(qDoc._id)}`,
    priority: 10,
    approved: true,
    active: true,
  });

  await LinkModel.create({
    userId,
    questionId: qDoc._id,
    answerId: aDoc._id,
    priority: 10,
    contextOverride: '',
  });

  return {
    id: String(qDoc._id),
    question: qDoc.questionText,
    answer: aDoc.answerText,
    answerId: String(aDoc._id),
    updatedAt: qDoc.updatedAt ? new Date(qDoc.updatedAt).toISOString() : null,
  };
}

/**
 * Updates a single Question -> Answer pair safely.
 * Uses copy-on-write if the underlying PersonalAnswer is shared across multiple
 * questions so editing one record NEVER silently alters another question's answer.
 */
export async function updatePersonalLibraryEntry(
  { userId, questionId, question, answer },
  models = {}
) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);
  const cleanQ = String(question || '').trim();
  const cleanA = String(answer || '').trim();
  const normalizedQuestion = normalizeLibraryText(cleanQ);
  const normalizedAnswer = normalizeLibraryText(cleanA);
  if (!cleanQ || !normalizedQuestion) {
    throw new AppError(400, 'Question is required.', { code: 'VALIDATION_ERROR' });
  }
  if (!cleanA) {
    throw new AppError(400, 'Answer is required.', { code: 'VALIDATION_ERROR' });
  }

  const qDoc = await QuestionModel.findOne({ _id: questionId, userId });
  if (!qDoc) {
    throw new AppError(404, 'Question not found.', { code: 'QUESTION_NOT_FOUND' });
  }

  const dup = await QuestionModel.findOne({
    userId,
    normalizedQuestion,
    _id: { $ne: qDoc._id },
  }).lean();
  if (dup) {
    throw new AppError(409, 'Another question with the same text already exists.', {
      code: 'DUPLICATE_QUESTION',
    });
  }

  qDoc.questionText = cleanQ;
  qDoc.normalizedQuestion = normalizedQuestion;
  qDoc.active = true;
  await qDoc.save();

  const links = await LinkModel.find({ userId, questionId: qDoc._id }).sort({ priority: -1 }).lean();
  const primaryLink = links[0] || null;
  let targetAnswerDoc = null;

  if (primaryLink) {
    const sharedLinks = await LinkModel.countDocuments({ userId, answerId: primaryLink.answerId });
    if (sharedLinks <= 1) {
      targetAnswerDoc = await AnswerModel.findOne({ _id: primaryLink.answerId, userId });
      if (targetAnswerDoc) {
        targetAnswerDoc.answerText = cleanA;
        targetAnswerDoc.normalizedAnswer = normalizedAnswer;
        targetAnswerDoc.approved = true;
        targetAnswerDoc.active = true;
        await targetAnswerDoc.save();
      }
    } else {
      // Copy-on-write: create a dedicated independent answer for this question
      // and repoint this question's link so other questions stay untouched!
      targetAnswerDoc = await AnswerModel.create({
        userId,
        answerText: cleanA,
        normalizedAnswer,
        category: 'general',
        answerType: 'text',
        context: `entry_${String(qDoc._id)}_${Date.now()}`,
        priority: 10,
        approved: true,
        active: true,
      });
      await LinkModel.deleteMany({ userId, questionId: qDoc._id });
      await LinkModel.create({
        userId,
        questionId: qDoc._id,
        answerId: targetAnswerDoc._id,
        priority: 10,
        contextOverride: '',
      });
    }
  }

  if (!targetAnswerDoc) {
    targetAnswerDoc = await AnswerModel.create({
      userId,
      answerText: cleanA,
      normalizedAnswer,
      category: 'general',
      answerType: 'text',
      context: `entry_${String(qDoc._id)}`,
      priority: 10,
      approved: true,
      active: true,
    });
    await LinkModel.create({
      userId,
      questionId: qDoc._id,
      answerId: targetAnswerDoc._id,
      priority: 10,
      contextOverride: '',
    });
  }

  return {
    id: String(qDoc._id),
    question: qDoc.questionText,
    answer: targetAnswerDoc.answerText,
    answerId: String(targetAnswerDoc._id),
    updatedAt: qDoc.updatedAt ? new Date(qDoc.updatedAt).toISOString() : null,
  };
}

/**
 * Deletes a single Question -> Answer entry.
 * Removes the question and its link, and cleans up the linked answer ONLY when
 * no other question references it.
 */
export async function deletePersonalLibraryEntry(
  { userId, questionId },
  models = {}
) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel } = defaultModels(models);

  const removed = await QuestionModel.findOneAndDelete({ _id: questionId, userId });
  if (!removed) {
    throw new AppError(404, 'Question not found.', { code: 'QUESTION_NOT_FOUND' });
  }

  const links = await LinkModel.find({ userId, questionId: removed._id }).lean();
  const candidateAnswerIds = links.map((l) => l.answerId);
  await LinkModel.deleteMany({ userId, questionId: removed._id });

  for (const ansId of candidateAnswerIds) {
    const remaining = await LinkModel.countDocuments({ userId, answerId: ansId });
    if (remaining === 0) {
      await AnswerModel.findOneAndDelete({ _id: ansId, userId });
    }
  }

  return { deleted: true, id: String(questionId) };
}

// ---------- OWNER-GATED IDEMPOTENT SEED ----------

// Deduplicates parallel first-load requests and ensures the latest seed version
// runs additive sync strictly once per userId per process lifecycle.
const seedInFlightByUser = new Map();
const seedSyncedVersionByUser = new Map();

/**
 * Automatically populates / additively syncs the verified owner Personal Answer Library
 * dataset strictly for `usahu4996@gmail.com`.
 *
 * - Never runs for other accounts.
 * - Never overwrites manually edited answers (matched by stable `key`) or user-created records.
 * - Never creates duplicates when re-run.
 */
export async function ensureOwnerInitialLibrarySeeded(
  { userId, userEmail = '' },
  models = {}
) {
  if (!userId) return { seeded: false };
  const { UserModel } = defaultModels(models);

  let effectiveEmail = String(userEmail || '').trim().toLowerCase();
  if (!effectiveEmail && typeof UserModel?.findById === 'function') {
    try {
      const q = UserModel.findById(userId);
      const u = typeof q?.lean === 'function' ? await q.lean() : await q;
      effectiveEmail = String(u?.email || '').trim().toLowerCase();
    } catch {
      effectiveEmail = '';
    }
  }

  if (effectiveEmail !== INITIAL_DATASET_OWNER_EMAIL) {
    return { seeded: false };
  }

  const key = String(userId);
  if (seedSyncedVersionByUser.get(key) === SEED_DATASET_VERSION) {
    return { seeded: false, alreadySynced: true };
  }
  if (seedInFlightByUser.has(key)) {
    return seedInFlightByUser.get(key);
  }

  const run = (async () => {
    const res = await seedInitialPersonalLibrary({ userId, userEmail: effectiveEmail }, models);
    seedSyncedVersionByUser.set(key, SEED_DATASET_VERSION);
    return { seeded: res.questionsCreated > 0 || res.answersCreated > 0, ...res };
  })().finally(() => {
    seedInFlightByUser.delete(key);
  });

  seedInFlightByUser.set(key, run);
  return run;
}

function isDuplicateKeyError(err) {
  if (Array.isArray(err?.writeErrors) && err.writeErrors.length > 0) {
    return err.writeErrors.every((e) => e?.code === 11000);
  }
  return err?.code === 11000;
}

function countSuccessfulBulkInserts(err, batchLength) {
  if (Number.isInteger(err?.result?.nInserted)) return err.result.nInserted;
  if (Array.isArray(err?.insertedDocs)) return err.insertedDocs.length;
  if (Array.isArray(err?.writeErrors)) return Math.max(0, batchLength - err.writeErrors.length);
  return 0;
}

async function bulkInsertIgnoringDuplicates(Model, docs = []) {
  if (!Array.isArray(docs) || docs.length === 0) {
    return { insertedDocs: [], insertedCount: 0, hadDuplicateKey: false };
  }

  if (typeof Model.insertMany === 'function') {
    try {
      const inserted = await Model.insertMany(docs, { ordered: false });
      const list = Array.isArray(inserted) ? inserted : [];
      return { insertedDocs: list, insertedCount: list.length, hadDuplicateKey: false };
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        const list = Array.isArray(err?.insertedDocs) ? err.insertedDocs : [];
        return {
          insertedDocs: list,
          insertedCount: countSuccessfulBulkInserts(err, docs.length),
          hadDuplicateKey: true,
        };
      }
      // Surface real non-duplicate failures so caller does NOT mark seed version synced.
      throw err;
    }
  }

  // Fallback for minimal test mocks lacking insertMany().
  const insertedDocs = [];
  let hadDuplicateKey = false;
  for (const item of docs) {
    try {
      const created = await Model.create(item);
      if (created) insertedDocs.push(created);
    } catch (err) {
      if (err?.code === 11000) {
        hadDuplicateKey = true;
        continue;
      }
      throw err;
    }
  }
  return { insertedDocs, insertedCount: insertedDocs.length, hadDuplicateKey };
}

/**
 * Resets in-memory seed sync cache (strictly for deterministic unit testing).
 */
export function __resetPersonalLibrarySeedSyncCacheForTests() {
  seedInFlightByUser.clear();
  seedSyncedVersionByUser.clear();
}

/**
 * Imports the initial curated Personal Answer Library dataset STRICTLY for the
 * authenticated owner account (usahu4996@gmail.com). Refuses to seed other users.
 *
 * Performance & reliability:
 * - Uses 3 bulk reads + batched `insertMany({ ordered: false })` (~6 MongoDB round-trips
 *   instead of ~2,534 sequential queries).
 * - Completely idempotent: re-running creates zero duplicates and NEVER overwrites or
 *   deletes existing user edits, custom entries, or existing links.
 * - Handles concurrent 11000 duplicate-key races safely and re-throws any non-11000 error
 *   so failed runs are never marked synced and can be retried cleanly.
 */
export async function seedInitialPersonalLibrary({ userId, userEmail = '' }, models = {}) {
  assertDatabaseConnected();
  const { QuestionModel, AnswerModel, LinkModel, UserModel } = defaultModels(models);

  let effectiveEmail = String(userEmail || '').trim().toLowerCase();
  if (!effectiveEmail && typeof UserModel?.findById === 'function') {
    const q = UserModel.findById(userId);
    const u = typeof q?.lean === 'function' ? await q.lean() : await q;
    effectiveEmail = String(u?.email || '').trim().toLowerCase();
  }

  if (effectiveEmail !== INITIAL_DATASET_OWNER_EMAIL) {
    throw new AppError(
      403,
      'This initial personal dataset is reserved exclusively for its owner account.',
      { code: 'SEED_OWNER_MISMATCH' }
    );
  }

  // 1. Bulk-load existing records for this user in 3 parallel queries.
  const [existingAnswers, existingQuestions, existingLinks] = await Promise.all([
    AnswerModel.find({ userId }).lean(),
    QuestionModel.find({ userId }).lean(),
    LinkModel.find({ userId }).lean(),
  ]);

  const answerByKey = new Map();
  const answerByDedupe = new Map();
  const indexAnswer = (doc) => {
    if (!doc?._id) return;
    const k = String(doc.key || '').trim();
    if (k && !answerByKey.has(k)) answerByKey.set(k, doc);
    const dedupe = `${doc.normalizedAnswer || normalizeLibraryText(doc.answerText)}||${doc.category || 'general'}||${doc.context || ''}`;
    if (!answerByDedupe.has(dedupe)) answerByDedupe.set(dedupe, doc);
  };
  for (const doc of existingAnswers || []) indexAnswer(doc);

  const questionByNorm = new Map();
  const indexQuestion = (doc) => {
    if (!doc?._id) return;
    const norm = doc.normalizedQuestion || normalizeLibraryText(doc.questionText);
    if (norm && !questionByNorm.has(norm)) questionByNorm.set(norm, doc);
  };
  for (const doc of existingQuestions || []) indexQuestion(doc);

  const existingLinkSet = new Set();
  for (const l of existingLinks || []) {
    if (l?.questionId && l?.answerId) {
      existingLinkSet.add(`${String(l.questionId)}||${String(l.answerId)}`);
    }
  }

  // 2. Plan & bulk-insert missing answers (preserving manually edited answers matched by `key`).
  const answersToInsert = [];
  const plannedAnswerKeys = new Set();
  const plannedAnswerDedupes = new Set();
  for (const group of INITIAL_LIBRARY_ENTRIES) {
    for (const ansDef of group.answers) {
      const normalizedAnswer = normalizeLibraryText(ansDef.answerText);
      const context = ansDef.context || '';
      const stableKey = String(ansDef.key || '').trim();
      const dedupe = `${normalizedAnswer}||${group.category}||${context}`;

      if ((stableKey && answerByKey.has(stableKey)) || answerByDedupe.has(dedupe)) {
        continue;
      }
      if ((stableKey && plannedAnswerKeys.has(stableKey)) || plannedAnswerDedupes.has(dedupe)) {
        continue;
      }
      if (stableKey) plannedAnswerKeys.add(stableKey);
      plannedAnswerDedupes.add(dedupe);
      answersToInsert.push({
        userId,
        answerText: ansDef.answerText,
        normalizedAnswer,
        category: group.category,
        answerType: ansDef.answerType || 'text',
        context,
        applicableRoles: ansDef.applicableRoles || [],
        applicableIndustries: ansDef.applicableIndustries || [],
        priority: ansDef.priority ?? 5,
        approved: ansDef.approved !== false,
        active: ansDef.active !== false,
        notes: ansDef.notes || '',
        key: stableKey,
      });
    }
  }

  const answerInsertRes = await bulkInsertIgnoringDuplicates(AnswerModel, answersToInsert);
  const answersCreated = answerInsertRes.insertedCount;
  if (answerInsertRes.hadDuplicateKey) {
    // Re-read once after concurrent 11000 race so all winning docs have real _id references.
    const refreshedAnswers = await AnswerModel.find({ userId }).lean();
    for (const doc of refreshedAnswers || []) indexAnswer(doc);
  } else {
    for (const doc of answerInsertRes.insertedDocs) indexAnswer(doc);
  }

  // 3. Plan & bulk-insert missing questions (preserving existing & custom questions).
  const questionsToInsert = [];
  const plannedQuestionNorms = new Set();
  for (const group of INITIAL_LIBRARY_ENTRIES) {
    for (const qText of group.questions) {
      const normalizedQuestion = normalizeLibraryText(qText);
      if (!normalizedQuestion) continue;
      if (questionByNorm.has(normalizedQuestion) || plannedQuestionNorms.has(normalizedQuestion)) {
        continue;
      }
      plannedQuestionNorms.add(normalizedQuestion);
      questionsToInsert.push({
        userId,
        questionText: qText,
        normalizedQuestion,
        category: group.category,
        description: group.description || '',
        active: true,
      });
    }
  }

  const questionInsertRes = await bulkInsertIgnoringDuplicates(QuestionModel, questionsToInsert);
  const questionsCreated = questionInsertRes.insertedCount;
  if (questionInsertRes.hadDuplicateKey) {
    const refreshedQuestions = await QuestionModel.find({ userId }).lean();
    for (const doc of refreshedQuestions || []) indexQuestion(doc);
  } else {
    for (const doc of questionInsertRes.insertedDocs) indexQuestion(doc);
  }

  // 4. Plan & bulk-insert missing links using real persisted question/answer _ids.
  const linksToInsert = [];
  const plannedLinkKeys = new Set();
  for (const group of INITIAL_LIBRARY_ENTRIES) {
    const answerDocs = [];
    for (const ansDef of group.answers) {
      const stableKey = String(ansDef.key || '').trim();
      const normalizedAnswer = normalizeLibraryText(ansDef.answerText);
      const context = ansDef.context || '';
      const dedupe = `${normalizedAnswer}||${group.category}||${context}`;
      const aDoc = (stableKey && answerByKey.get(stableKey)) || answerByDedupe.get(dedupe) || null;
      if (aDoc?._id) answerDocs.push({ doc: aDoc, priority: Number(ansDef.priority ?? aDoc.priority ?? 5) });
    }
    if (answerDocs.length === 0) continue;

    for (const qText of group.questions) {
      const normalizedQuestion = normalizeLibraryText(qText);
      const qDoc = questionByNorm.get(normalizedQuestion);
      if (!qDoc?._id) continue;

      for (const { doc: aDoc, priority } of answerDocs) {
        const lk = `${String(qDoc._id)}||${String(aDoc._id)}`;
        if (existingLinkSet.has(lk) || plannedLinkKeys.has(lk)) continue;
        plannedLinkKeys.add(lk);
        linksToInsert.push({
          userId,
          questionId: qDoc._id,
          answerId: aDoc._id,
          priority,
          contextOverride: '',
        });
      }
    }
  }

  const linkInsertRes = await bulkInsertIgnoringDuplicates(LinkModel, linksToInsert);
  const linksCreated = linkInsertRes.insertedCount;

  return {
    ok: true,
    questionsCreated,
    answersCreated,
    linksCreated,
  };
}
