import mongoose from 'mongoose';

const questionAnswerLinkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PersonalQuestion',
      required: true,
      index: true,
    },
    answerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PersonalAnswer',
      required: true,
      index: true,
    },
    priority: {
      type: Number,
      default: 5,
      min: 1,
      max: 100,
    },
    contextOverride: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
    collection: 'question_answer_links',
  }
);

questionAnswerLinkSchema.index(
  { userId: 1, questionId: 1, answerId: 1 },
  { unique: true, name: 'unique_user_question_answer_link' }
);
questionAnswerLinkSchema.index(
  { userId: 1, answerId: 1 },
  { name: 'idx_qal_user_answer' }
);

export function toPublicQuestionAnswerLink(rawDoc) {
  if (!rawDoc) return null;
  const doc = typeof rawDoc.toObject === 'function' ? rawDoc.toObject() : rawDoc;
  return {
    id: doc._id ? String(doc._id) : undefined,
    questionId: doc.questionId ? String(doc.questionId) : '',
    answerId: doc.answerId ? String(doc.answerId) : '',
    priority: Number(doc.priority ?? 5),
    contextOverride: doc.contextOverride || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export const QuestionAnswerLink =
  mongoose.models.QuestionAnswerLink ||
  mongoose.model('QuestionAnswerLink', questionAnswerLinkSchema);
