import mongoose from 'mongoose';

/**
 * Shared, strictly non-PII ATS pattern learning schema.
 * Captures reusable selector/workflow patterns per host and ATS adapter so
 * future autonomous applications become more reliable without ever sharing
 * personal user information or answers across accounts.
 */
const atsPatternSchema = new mongoose.Schema(
  {
    host: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    adapterName: {
      type: String,
      default: 'generic',
      trim: true,
      maxlength: 60,
    },
    successfulCtaLabels: { type: [String], default: [] },
    successfulNextLabels: { type: [String], default: [] },
    successfulSubmitLabels: { type: [String], default: [] },
    confirmationPhrases: { type: [String], default: [] },
    failedStrategies: {
      type: Map,
      of: Number,
      default: () => ({}),
    },
    successCount: { type: Number, default: 0, min: 0 },
    failCount: { type: Number, default: 0, min: 0 },
    avgFieldsFilled: { type: Number, default: 0, min: 0 },
    lastOutcomeAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    collection: 'ats_patterns',
  }
);

atsPatternSchema.index({ host: 1 }, { unique: true, name: 'unique_ats_pattern_host' });

export const AtsPattern =
  mongoose.models.AtsPattern || mongoose.model('AtsPattern', atsPatternSchema);
