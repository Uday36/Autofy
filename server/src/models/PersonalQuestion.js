import mongoose from 'mongoose';

const personalQuestionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    normalizedQuestion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    category: {
      type: String,
      default: 'general',
      trim: true,
      maxlength: 80,
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 600,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'personal_questions',
  }
);

personalQuestionSchema.index(
  { userId: 1, normalizedQuestion: 1 },
  { unique: true, name: 'unique_user_normalized_question' }
);
personalQuestionSchema.index(
  { userId: 1, category: 1, active: 1 },
  { name: 'idx_personal_questions_user_category' }
);

export function toPublicPersonalQuestion(rawDoc, { linkedAnswerCount = undefined, linkedAnswers = undefined } = {}) {
  if (!rawDoc) return null;
  const doc = typeof rawDoc.toObject === 'function' ? rawDoc.toObject() : rawDoc;
  const out = {
    id: doc._id ? String(doc._id) : undefined,
    questionText: doc.questionText || '',
    normalizedQuestion: doc.normalizedQuestion || '',
    category: doc.category || 'general',
    description: doc.description || '',
    active: doc.active !== false,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
  if (linkedAnswerCount !== undefined) out.linkedAnswerCount = linkedAnswerCount;
  if (linkedAnswers !== undefined) out.linkedAnswers = linkedAnswers;
  return out;
}

export const PersonalQuestion =
  mongoose.models.PersonalQuestion ||
  mongoose.model('PersonalQuestion', personalQuestionSchema);
