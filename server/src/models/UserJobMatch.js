import mongoose from 'mongoose';

const userJobMatchSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobId: { type: String, required: true, trim: true, maxlength: 320 },
    matchScore: { type: Number, required: true, min: 0, max: 100 },
    matchingSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    experienceCompatibility: {
      type: String,
      enum: ['strong', 'acceptable', 'stretch', 'unknown', 'ineligible'],
      default: 'unknown',
    },
    locationCompatibility: {
      type: String,
      enum: ['match', 'remote', 'relocation_possible', 'restricted', 'unknown'],
      default: 'unknown',
    },
    explanation: { type: String, trim: true, default: '', maxlength: 600 },
    usedGemini: { type: Boolean, default: false },
    profileVersion: { type: String, required: true, trim: true, maxlength: 100 },
    jobVersion: { type: String, required: true, trim: true, maxlength: 100 },
    algorithmVersion: { type: String, required: true, trim: true, maxlength: 40 },
    matchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'user_job_matches' }
);

userJobMatchSchema.index(
  { userId: 1, jobId: 1, algorithmVersion: 1 },
  { unique: true, name: 'unique_user_job_match' }
);
userJobMatchSchema.index({ userId: 1, matchScore: -1 });

export const UserJobMatch =
  mongoose.models.UserJobMatch || mongoose.model('UserJobMatch', userJobMatchSchema);
