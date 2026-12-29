import mongoose from 'mongoose';

export const SOURCE_TYPES = Object.freeze([
  'JOB_API',
  'RSS_FEED',
  'ATS',
  'CAREER_PAGE',
  'JOB_PLATFORM',
  'BROWSER_DISCOVERY',
]);

export const SOURCE_STATES = Object.freeze([
  'ACTIVE',
  'PAUSED',
  'FAILED',
  'RESTRICTED',
  'NEEDS_CONFIGURATION',
]);

const jobSourceSchema = new mongoose.Schema(
  {
    sourceId: { type: String, required: true, trim: true, maxlength: 80 },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    provider: { type: String, required: true, trim: true, maxlength: 80 },
    sourceType: { type: String, enum: SOURCE_TYPES, required: true },
    accessMethod: { type: String, trim: true, default: 'public_api', maxlength: 80 },
    status: { type: String, enum: SOURCE_STATES, default: 'PAUSED', index: true },
    supportedCountries: { type: [String], default: ['GLOBAL'] },
    supportedJobTypes: { type: [String], default: ['full-time', 'internship', 'contract'] },
    supportedLocations: { type: [String], default: [] },
    rateLimit: {
      requestsPerMinute: { type: Number, default: 20, min: 1 },
      minDelayMs: { type: Number, default: 250, min: 0 },
    },
    refreshIntervalMs: { type: Number, default: 6 * 60 * 60 * 1000, min: 60 * 1000 },
    lastSuccessfulSync: { type: Date, default: null },
    lastAttemptedSync: { type: Date, default: null },
    lastError: { type: String, trim: true, default: '', maxlength: 400 },
    totalJobsDiscovered: { type: Number, default: 0, min: 0 },
    failureCount: { type: Number, default: 0, min: 0 },
    checkpoint: { type: mongoose.Schema.Types.Mixed, default: null },
    termsVerifiedAt: { type: Date, default: null },
    enabled: { type: Boolean, default: true, index: true },
    note: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true, collection: 'job_sources' }
);

jobSourceSchema.index({ sourceId: 1 }, { unique: true, name: 'unique_job_source_id' });
jobSourceSchema.index({ enabled: 1, status: 1, lastSuccessfulSync: 1 });

export const JobSource =
  mongoose.models.JobSource || mongoose.model('JobSource', jobSourceSchema);
