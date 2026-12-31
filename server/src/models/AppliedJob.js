import mongoose from 'mongoose';
import { APPLIED_JOBS_TTL_MS } from '../../../shared/constants.js';

const appliedJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    jobKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 360,
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 220,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 180,
    },
    portal: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 900,
    },
    status: {
      type: String,
      enum: ['submitted_confirmed'],
      default: 'submitted_confirmed',
      required: true,
    },
    confirmationText: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    appliedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + APPLIED_JOBS_TTL_MS),
    },
  },
  {
    timestamps: true,
    collection: 'applied_jobs',
  }
);

// Server-side MongoDB TTL index: documents automatically expire 3 days after `appliedAt`.
appliedJobSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'applied_jobs_3d_ttl' }
);

// Prevent duplicate confirmed records for the same user + canonical job.
appliedJobSchema.index(
  { userId: 1, jobKey: 1 },
  { unique: true, name: 'unique_user_applied_job' }
);

appliedJobSchema.index({ userId: 1, appliedAt: -1 });

export function toPublicAppliedJob(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id || ''),
    jobKey: String(doc.jobKey || ''),
    jobTitle: doc.jobTitle || '',
    companyName: doc.companyName || '',
    portal: doc.portal || '',
    jobUrl: doc.jobUrl || '',
    status: doc.status || 'submitted_confirmed',
    confirmationText: doc.confirmationText || '',
    appliedAt: doc.appliedAt instanceof Date ? doc.appliedAt.toISOString() : doc.appliedAt || '',
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt || '',
  };
}

export const AppliedJob =
  mongoose.models.AppliedJob || mongoose.model('AppliedJob', appliedJobSchema);
