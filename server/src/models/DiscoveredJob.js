import mongoose from 'mongoose';

const discoveredJobSchema = new mongoose.Schema(
  {
    externalId: { type: String, required: true, trim: true, maxlength: 260 },
    dedupeKey: { type: String, required: true, trim: true, maxlength: 320, index: true },
    title: { type: String, required: true, trim: true, maxlength: 240 },
    company: { type: String, required: true, trim: true, maxlength: 180 },
    companyLogo: { type: String, trim: true, default: '', maxlength: 500 },
    location: { type: String, trim: true, default: 'Unspecified', maxlength: 200 },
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
    salary: { type: String, trim: true, default: '', maxlength: 120 },
    descriptionExcerpt: { type: String, trim: true, default: '', maxlength: 400 },
    skills: { type: [String], default: [] },
    sourceId: { type: String, required: true, trim: true, maxlength: 60 },
    sourceName: { type: String, required: true, trim: true, maxlength: 80 },
    isOfficialAts: { type: Boolean, default: false },
    sourceUrl: { type: String, trim: true, default: '', maxlength: 800 },
    applyUrl: { type: String, required: true, trim: true, maxlength: 800 },
    postedAt: { type: Date, default: null },
    closesAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['active', 'expired', 'closed', 'needs_recheck'],
      default: 'active',
      index: true,
    },
    statusReason: { type: String, trim: true, default: '', maxlength: 160 },
    lastSeenAt: { type: Date, default: Date.now },
    lastCheckedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

discoveredJobSchema.index({ sourceId: 1, externalId: 1 }, { unique: true });
discoveredJobSchema.index({ status: 1, postedAt: -1 });
discoveredJobSchema.index({ status: 1, closesAt: 1 });
discoveredJobSchema.index({ status: 1, workMode: 1, experienceLevel: 1 });

export const DiscoveredJob =
  mongoose.models.DiscoveredJob || mongoose.model('DiscoveredJob', discoveredJobSchema);
