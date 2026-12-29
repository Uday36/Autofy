import mongoose from 'mongoose';

export const USER_JOB_ACTION_TYPES = Object.freeze([
  'saved',
  'hidden',
  'applied',
  'opened',
]);

const userJobActionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: String, required: true, trim: true, maxlength: 320 },
    canonicalUrl: { type: String, trim: true, default: '', maxlength: 800 },
    action: { type: String, enum: USER_JOB_ACTION_TYPES, required: true, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true, collection: 'user_job_actions' }
);

userJobActionSchema.index(
  { userId: 1, jobId: 1, action: 1 },
  { unique: true, name: 'unique_user_job_action' }
);
userJobActionSchema.index({ userId: 1, action: 1, updatedAt: -1 });

export const UserJobAction =
  mongoose.models.UserJobAction || mongoose.model('UserJobAction', userJobActionSchema);
