import mongoose from 'mongoose';

export const PERSONAL_ANSWER_TYPES = Object.freeze([
  'text',
  'short',
  'medium',
  'detailed',
  'phone',
  'date',
  'url',
  'select',
  'radio',
  'checkbox',
  'skills',
  'education',
  'project',
  'boolean',
]);

const personalAnswerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    answerText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    normalizedAnswer: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    category: {
      type: String,
      default: 'general',
      trim: true,
      maxlength: 80,
      index: true,
    },
    answerType: {
      type: String,
      enum: PERSONAL_ANSWER_TYPES,
      default: 'text',
    },
    context: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    applicableRoles: {
      type: [String],
      default: [],
    },
    applicableIndustries: {
      type: [String],
      default: [],
    },
    priority: {
      type: Number,
      default: 5,
      min: 1,
      max: 100,
    },
    approved: {
      type: Boolean,
      default: true,
      index: true,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 600,
    },
    key: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
  },
  {
    timestamps: true,
    collection: 'personal_answers',
  }
);

personalAnswerSchema.index(
  { userId: 1, normalizedAnswer: 1, category: 1, context: 1 },
  { name: 'idx_personal_answers_dedupe' }
);
personalAnswerSchema.index(
  { userId: 1, approved: 1, active: 1, priority: -1 },
  { name: 'idx_personal_answers_retrieval' }
);

export function toPublicPersonalAnswer(rawDoc, { linkedQuestionCount = undefined, linkedQuestions = undefined } = {}) {
  if (!rawDoc) return null;
  const doc = typeof rawDoc.toObject === 'function' ? rawDoc.toObject() : rawDoc;
  const out = {
    id: doc._id ? String(doc._id) : undefined,
    answerText: doc.answerText || '',
    normalizedAnswer: doc.normalizedAnswer || '',
    category: doc.category || 'general',
    answerType: doc.answerType || 'text',
    context: doc.context || '',
    applicableRoles: Array.isArray(doc.applicableRoles) ? doc.applicableRoles : [],
    applicableIndustries: Array.isArray(doc.applicableIndustries) ? doc.applicableIndustries : [],
    priority: Number(doc.priority ?? 5),
    approved: doc.approved !== false,
    active: doc.active !== false,
    notes: doc.notes || '',
    key: doc.key || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
  if (linkedQuestionCount !== undefined) out.linkedQuestionCount = linkedQuestionCount;
  if (linkedQuestions !== undefined) out.linkedQuestions = linkedQuestions;
  return out;
}

export const PersonalAnswer =
  mongoose.models.PersonalAnswer ||
  mongoose.model('PersonalAnswer', personalAnswerSchema);
