import mongoose from 'mongoose';
import { analyzeQuestionSemantics } from '../../../shared/answerSemantics.js';
import { ANSWER_SOURCES, ANSWER_STATUS } from '../../../shared/constants.js';
import { AnswerMemory, toPublicAnswerMemory } from '../models/AnswerMemory.js';
import { JobAnalysis } from '../models/JobAnalysis.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiApplicationAnswers } from './aiProviderService.js';
import {
  buildVerifiedCandidateSnapshot,
  classifyQuestionTopic,
  findRelevantMemoryEntries,
  guardApplicationAnswer,
  isSensitiveQuestion,
} from './applicationAnswerGuardService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

/**
 * Generates grounded, job-specific answers for a batch of open-ended application questions.
 * - Never sends sensitive questions to AI.
 * - Never calls AI when the user has zero verified profile/resume evidence.
 * - Always re-evaluates relevant saved AnswerMemory entries against the active job context.
 */
export async function generateApplicationAnswers(
  { userId, questions = [], jobContext = {}, jobAnalysisId = null },
  {
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    AnalysisModel = JobAnalysis,
    MemoryModel = AnswerMemory,
    aiRunner = runGeminiApplicationAnswers,
  } = {}
) {
  assertDatabaseConnected();

  const [profileDoc, resumeDoc, analysisDoc, memoryDocs] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
    jobAnalysisId ? AnalysisModel.findOne({ _id: jobAnalysisId, userId }).lean() : Promise.resolve(null),
    MemoryModel.find({ userId }).sort({ updatedAt: -1 }).limit(100).lean(),
  ]);

  if (jobAnalysisId && !analysisDoc) {
    throw new AppError(404, 'Referenced job analysis not found.', {
      code: 'JOB_ANALYSIS_NOT_FOUND',
    });
  }

  const effectiveJobContext = {
    jobTitle: jobContext.jobTitle || analysisDoc?.jobInfo?.jobTitle || '',
    companyName: jobContext.companyName || analysisDoc?.jobInfo?.companyName || '',
    location: jobContext.location || analysisDoc?.jobInfo?.location || '',
    jobDescription: jobContext.jobDescription || analysisDoc?.rawDescriptionExcerpt || '',
  };

  const snapshot = buildVerifiedCandidateSnapshot(
    profileDoc,
    resumeDoc?.parsedData || null
  );

  const sensitiveItems = [];
  const eligibleQuestions = [];
  const relevantMemoriesByField = {};

  for (const question of questions) {
    if (isSensitiveQuestion(question.label)) {
      sensitiveItems.push(question);
      continue;
    }
    eligibleQuestions.push(question);
    const matches = findRelevantMemoryEntries(question.label, memoryDocs || []);
    if (matches.length > 0) {
      relevantMemoriesByField[question.fieldId] = matches;
    }
  }

  let aiAnswerMap = new Map();
  let providerMeta = null;

  if (eligibleQuestions.length > 0 && snapshot.hasEvidence) {
    const aiResult = await aiRunner({
      questions: eligibleQuestions,
      snapshot,
      jobContext: effectiveJobContext,
      relevantMemoriesByField,
    });
    providerMeta = {
      provider: aiResult.provider || 'gemini',
      model: aiResult.model || null,
    };
    for (const item of aiResult.answers || []) {
      if (item?.fieldId) {
        aiAnswerMap.set(item.fieldId, item);
      }
    }
  }

  const results = [];
  const usedMemoryIds = new Set();

  for (const question of questions) {
    const guarded = guardApplicationAnswer({
      questionItem: question,
      aiAnswer: aiAnswerMap.get(question.fieldId) || null,
      snapshot,
      jobContext: effectiveJobContext,
      jobAnalysis: analysisDoc,
      relevantMemories: relevantMemoriesByField[question.fieldId] || [],
    });

    if (guarded.status === ANSWER_STATUS.READY && guarded.usedMemoryId) {
      usedMemoryIds.add(guarded.usedMemoryId);
    }

    results.push(guarded);
  }

  if (usedMemoryIds.size > 0 && typeof MemoryModel.updateMany === 'function') {
    await MemoryModel.updateMany(
      { _id: { $in: Array.from(usedMemoryIds) }, userId },
      { $inc: { usageCount: 1 }, $set: { lastUsedAt: new Date() } }
    );
  }

  return {
    answers: results,
    meta: {
      total: questions.length,
      sensitiveBlocked: sensitiveItems.length,
      hasVerifiedEvidence: snapshot.hasEvidence,
      provider: providerMeta?.provider || null,
      model: providerMeta?.model || null,
    },
  };
}

export async function listAnswerMemories(
  { userId, limit = 50 },
  { MemoryModel = AnswerMemory } = {}
) {
  assertDatabaseConnected();
  const docs = await MemoryModel.find({ userId })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();
  return docs.map(toPublicAnswerMemory);
}

export async function createAnswerMemory(
  { userId, questionText, answerText, source = ANSWER_SOURCES.USER_CUSTOM, jobContextHint = '' },
  { MemoryModel = AnswerMemory } = {}
) {
  assertDatabaseConnected();

  if (isSensitiveQuestion(questionText)) {
    throw new AppError(
      400,
      'Sensitive or personal answers (salary, notice period, work authorization, demographics, legal) cannot be saved to reusable answer memory.',
      { code: 'SENSITIVE_ANSWER_NOT_ALLOWED' }
    );
  }

  const sem = analyzeQuestionSemantics(questionText, jobContextHint);
  const normalizedTopic = classifyQuestionTopic(questionText);
  const cleanQuestion = questionText.trim();
  const cleanAnswer = answerText.trim();
  const cleanHint = String(jobContextHint || '').trim();
  const normQuestionLower = cleanQuestion.toLowerCase().replace(/\s+/g, ' ');

  // Prevent duplicate/conflicting memory entries for the same user + same question/meaning+context.
  if (typeof MemoryModel.find === 'function') {
    const query = MemoryModel.find({ userId });
    const sorted = typeof query?.sort === 'function' ? query.sort({ updatedAt: -1 }) : query;
    const limited = typeof sorted?.limit === 'function' ? sorted.limit(100) : sorted;
    const candidates = limited && typeof limited.then === 'function' ? await limited : null;
    const existing = Array.isArray(candidates)
      ? candidates.find((doc) => {
          const docQ = String(doc?.questionText || '').trim().toLowerCase().replace(/\s+/g, ' ');
          if (docQ && docQ === normQuestionLower) return true;
          if (
            sem.normalizedTopic !== 'general_question' &&
            doc?.normalizedMeaning === sem.normalizedMeaning &&
            String(doc?.contextKey || '') === String(sem.contextKey || '')
          ) {
            return true;
          }
          return false;
        })
      : null;

    if (existing && typeof existing.save === 'function') {
      existing.questionText = cleanQuestion;
      existing.normalizedTopic = normalizedTopic;
      existing.category = sem.category;
      existing.normalizedMeaning = sem.normalizedMeaning;
      existing.contextKey = sem.contextKey;
      existing.answerText = cleanAnswer;
      existing.source = source === ANSWER_SOURCES.USER_CUSTOM ? ANSWER_SOURCES.USER_EDITED : source;
      existing.verificationStatus = 'edited';
      if (cleanHint) existing.jobContextHint = cleanHint;
      await existing.save();
      return toPublicAnswerMemory(existing);
    }
  }

  const created = await MemoryModel.create({
    userId,
    questionText: cleanQuestion,
    normalizedTopic,
    category: sem.category,
    normalizedMeaning: sem.normalizedMeaning,
    contextKey: sem.contextKey,
    verificationStatus: 'user_confirmed',
    answerText: cleanAnswer,
    source,
    jobContextHint: cleanHint,
  });

  return toPublicAnswerMemory(created);
}

export async function updateAnswerMemory(
  { userId, id, patch },
  { MemoryModel = AnswerMemory } = {}
) {
  assertDatabaseConnected();

  if (patch.questionText !== undefined && isSensitiveQuestion(patch.questionText)) {
    throw new AppError(
      400,
      'Sensitive or personal questions cannot be stored in reusable answer memory.',
      { code: 'SENSITIVE_ANSWER_NOT_ALLOWED' }
    );
  }

  const existing = await MemoryModel.findOne({ _id: id, userId });
  if (!existing) {
    throw new AppError(404, 'Saved answer not found.', { code: 'ANSWER_MEMORY_NOT_FOUND' });
  }

  if (patch.questionText !== undefined) {
    existing.questionText = patch.questionText.trim();
    existing.normalizedTopic = classifyQuestionTopic(existing.questionText);
  }
  if (patch.answerText !== undefined) {
    existing.answerText = patch.answerText.trim();
    existing.source = ANSWER_SOURCES.USER_EDITED;
    existing.verificationStatus = 'edited';
  }
  if (patch.jobContextHint !== undefined) {
    existing.jobContextHint = patch.jobContextHint.trim();
  }
  if (patch.questionText !== undefined || patch.jobContextHint !== undefined) {
    const sem = analyzeQuestionSemantics(existing.questionText, existing.jobContextHint || '');
    existing.category = sem.category;
    existing.normalizedMeaning = sem.normalizedMeaning;
    existing.contextKey = sem.contextKey;
  }

  await existing.save();
  return toPublicAnswerMemory(existing);
}

export async function deleteAnswerMemory(
  { userId, id },
  { MemoryModel = AnswerMemory } = {}
) {
  assertDatabaseConnected();
  const deleted = await MemoryModel.findOneAndDelete({ _id: id, userId }).lean();
  if (!deleted) {
    throw new AppError(404, 'Saved answer not found.', { code: 'ANSWER_MEMORY_NOT_FOUND' });
  }
  return { deleted: true, id: String(id) };
}
