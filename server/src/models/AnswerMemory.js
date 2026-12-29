import mongoose from 'mongoose';
import { ANSWER_MEMORY_CATEGORIES, ANSWER_SOURCES } from '../../../shared/constants.js';

const MEMORY_SOURCE_VALUES = [
  ANSWER_SOURCES.USER_APPROVED,
  ANSWER_SOURCES.USER_EDITED,
  ANSWER_SOURCES.USER_CUSTOM,
];

const MEMORY_CATEGORY_VALUES = Object.values(ANSWER_MEMORY_CATEGORIES);

const answerMemorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    normalizedTopic: {
      type: String,
      default: 'general_question',
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: MEMORY_CATEGORY_VALUES,
      default: ANSWER_MEMORY_CATEGORIES.COMMON,
    },
    normalizedMeaning: {
      type: String,
      default: 'general_application_question',
      trim: true,
      maxlength: 120,
    },
    contextKey: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    verificationStatus: {
      type: String,
      enum: ['user_confirmed', 'edited'],
      default: 'user_confirmed',
    },
    answerText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2500,
    },
    source: {
      type: String,
      enum: MEMORY_SOURCE_VALUES,
      default: ANSWER_SOURCES.USER_CUSTOM,
    },
    jobContextHint: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    usageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'answer_memories',
  }
);

answerMemorySchema.index({ userId: 1, updatedAt: -1 }, { name: 'answer_memory_user_updated' });
answerMemorySchema.index({ userId: 1, normalizedTopic: 1 }, { name: 'answer_memory_user_topic' });
answerMemorySchema.index({ userId: 1, category: 1, contextKey: 1 }, { name: 'answer_memory_user_context' });

export function toPublicAnswerMemory(rawDoc) {
  if (!rawDoc) return null;
  const doc = typeof rawDoc.toObject === 'function' ? rawDoc.toObject() : rawDoc;
  return {
    id: doc._id ? String(doc._id) : undefined,
    questionText: doc.questionText || '',
    normalizedTopic: doc.normalizedTopic || 'general_question',
    category: doc.category || ANSWER_MEMORY_CATEGORIES.COMMON,
    normalizedMeaning: doc.normalizedMeaning || 'general_application_question',
    contextKey: doc.contextKey || '',
    verificationStatus: doc.verificationStatus || 'user_confirmed',
    answerText: doc.answerText || '',
    source: doc.source || ANSWER_SOURCES.USER_CUSTOM,
    jobContextHint: doc.jobContextHint || '',
    lastUsedAt: doc.lastUsedAt ? new Date(doc.lastUsedAt).toISOString() : null,
    usageCount: Number(doc.usageCount || 0),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export const AnswerMemory =
  mongoose.models.AnswerMemory || mongoose.model('AnswerMemory', answerMemorySchema);
