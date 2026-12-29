import mongoose from 'mongoose';

const sourceReferenceSchema = new mongoose.Schema(
  {
    sourceId: { type: String, required: true, trim: true, maxlength: 80 },
    externalJobId: { type: String, required: true, trim: true, maxlength: 260 },
    sourceUrl: { type: String, trim: true, default: '', maxlength: 800 },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const discoveredJobSchema = new mongoose.Schema(
  {
    externalId: { type: String, required: true, trim: true, maxlength: 260 },
    dedupeKey: { type: String, required: true, trim: true, maxlength: 320, index: true },
    companyId: { type: String, trim: true, default: '', maxlength: 140, index: true },
    title: { type: String, required: true, trim: true, maxlength: 240 },
    company: { type: String, required: true, trim: true, maxlength: 180 },
    companyLogo: { type: String, trim: true, default: '', maxlength: 500 },
    location: { type: String, trim: true, default: 'Unspecified', maxlength: 200 },
    locationInfo: {
      city: { type: String, trim: true, default: '', maxlength: 100 },
      region: { type: String, trim: true, default: '', maxlength: 100 },
      country: { type: String, trim: true, default: '', maxlength: 80, index: true },
      remote: { type: Boolean, default: false },
    },
    workMode: {
      type: String,
      enum: ['remote', 'hybrid', 'onsite', 'unknown'],
      default: 'unknown',
      index: true,
    },
    jobType: { type: String, trim: true, default: '', maxlength: 80 },
    experienceLevel: {
      type: String,
      enum: ['intern', 'fresher', 'entry', 'mid', 'senior', 'unknown'],
      default: 'unknown',
      index: true,
    },
    experience: {
      min: { type: Number, default: null },
      max: { type: Number, default: null },
    },
    salary: { type: String, trim: true, default: '', maxlength: 120 },
    description: { type: String, trim: true, default: '', maxlength: 16000 },
    descriptionExcerpt: { type: String, trim: true, default: '', maxlength: 400 },
    descriptionHash: { type: String, trim: true, default: '', maxlength: 64, index: true },
    descriptionVersion: { type: Number, default: 1 },
    skills: { type: [String], default: [] },
    sourceId: { type: String, required: true, trim: true, maxlength: 60 },
    sourceName: { type: String, required: true, trim: true, maxlength: 80 },
    isOfficialAts: { type: Boolean, default: false },
    sourceUrl: { type: String, trim: true, default: '', maxlength: 800 },
    applyUrl: { type: String, required: true, trim: true, maxlength: 800 },
    canonicalApplyUrl: { type: String, trim: true, default: '', maxlength: 800, index: true },
    sources: { type: [sourceReferenceSchema], default: [] },
    postedAt: { type: Date, default: null },
    closesAt: { type: Date, default: null },
    firstSeenAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['active', 'expired', 'closed', 'needs_recheck'],
      default: 'active',
      index: true,
    },
    freshnessStatus: {
      type: String,
      enum: ['ACTIVE', 'UNVERIFIED', 'CLOSED'],
      default: 'ACTIVE',
      index: true,
    },
    statusReason: { type: String, trim: true, default: '', maxlength: 160 },
    closureReason: { type: String, trim: true, default: '', maxlength: 200 },
    lastSourceResponse: { type: String, trim: true, default: '', maxlength: 80 },
    verificationAttempts: { type: Number, default: 0 },
    lastSeenAt: { type: Date, default: Date.now },
    lastCheckedAt: { type: Date, default: Date.now },
    lastVerifiedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

discoveredJobSchema.index({ sourceId: 1, externalId: 1 }, { unique: true });
discoveredJobSchema.index({ status: 1, postedAt: -1 });
discoveredJobSchema.index({ status: 1, closesAt: 1 });
discoveredJobSchema.index({ status: 1, workMode: 1, experienceLevel: 1 });
discoveredJobSchema.index({ freshnessStatus: 1, lastVerifiedAt: 1 });
discoveredJobSchema.index({ 'locationInfo.country': 1, freshnessStatus: 1, postedAt: -1 });
discoveredJobSchema.index(
  { title: 'text', company: 'text', skills: 'text', location: 'text' },
  { name: 'idx_job_search_text' }
);

export const DiscoveredJob =
  mongoose.models.DiscoveredJob || mongoose.model('DiscoveredJob', discoveredJobSchema);
