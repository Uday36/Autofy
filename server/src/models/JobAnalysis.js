import mongoose from 'mongoose';
import { JOB_FIT_LEVELS } from '../../../shared/constants.js';

const jobInfoSchema = new mongoose.Schema(
  {
    jobTitle: { type: String, default: '', trim: true, maxlength: 180 },
    companyName: { type: String, default: '', trim: true, maxlength: 180 },
    location: { type: String, default: '', trim: true, maxlength: 180 },
    employmentType: { type: String, default: '', trim: true, maxlength: 80 },
    experienceRequirements: { type: String, default: '', trim: true, maxlength: 300 },
    responsibilities: { type: [String], default: [] },
    requiredSkills: { type: [String], default: [] },
    preferredSkills: { type: [String], default: [] },
  },
  { _id: false }
);

const matchingSkillSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true, trim: true, maxlength: 120 },
    priority: { type: String, enum: ['mandatory', 'preferred'], required: true },
    matchLevel: { type: String, enum: ['confirmed', 'partial'], required: true },
    evidenceSource: { type: String, default: '', trim: true, maxlength: 120 },
    evidenceDetail: { type: String, default: '', trim: true, maxlength: 260 },
  },
  { _id: false }
);

const missingSkillSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true, trim: true, maxlength: 120 },
    priority: { type: String, enum: ['mandatory', 'preferred'], required: true },
    note: { type: String, default: '', trim: true, maxlength: 260 },
  },
  { _id: false }
);

const relevantExperienceSchema = new mongoose.Schema(
  {
    area: { type: String, required: true, trim: true, maxlength: 160 },
    evidenceSource: { type: String, default: '', trim: true, maxlength: 120 },
    relevance: { type: String, default: '', trim: true, maxlength: 280 },
  },
  { _id: false }
);

const countsSchema = new mongoose.Schema(
  {
    mandatoryMatched: { type: Number, default: 0, min: 0 },
    mandatoryPartial: { type: Number, default: 0, min: 0 },
    mandatoryMissing: { type: Number, default: 0, min: 0 },
    preferredMatched: { type: Number, default: 0, min: 0 },
    preferredPartial: { type: Number, default: 0, min: 0 },
    preferredMissing: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const matchingSchema = new mongoose.Schema(
  {
    overallFitLevel: {
      type: String,
      enum: Object.values(JOB_FIT_LEVELS),
      default: JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA,
    },
    overallSummary: { type: String, default: '', trim: true, maxlength: 1200 },
    matchingSkills: { type: [matchingSkillSchema], default: [] },
    missingSkills: { type: [missingSkillSchema], default: [] },
    relevantExperience: { type: [relevantExperienceSchema], default: [] },
    strengths: { type: [String], default: [] },
    gaps: { type: [String], default: [] },
    counts: { type: countsSchema, default: () => ({}) },
  },
  { _id: false }
);

const profileSnapshotMetaSchema = new mongoose.Schema(
  {
    hasProfile: { type: Boolean, default: false },
    hasResume: { type: Boolean, default: false },
    resumeFileName: { type: String, default: null, trim: true, maxlength: 180 },
    profileUpdatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const aiProviderSchema = new mongoose.Schema(
  {
    provider: { type: String, default: 'gemini', trim: true, maxlength: 40 },
    model: { type: String, default: '', trim: true, maxlength: 80 },
  },
  { _id: false }
);

const jobAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sourceUrl: { type: String, default: null, trim: true, maxlength: 300 },
    sourceDomain: { type: String, default: null, trim: true, maxlength: 120 },
    jobInfo: { type: jobInfoSchema, default: () => ({}) },
    rawDescriptionExcerpt: { type: String, default: '', trim: true, maxlength: 600 },
    descriptionLength: { type: Number, default: 0, min: 0 },
    profileSnapshotMeta: { type: profileSnapshotMetaSchema, default: () => ({}) },
    matching: { type: matchingSchema, default: () => ({}) },
    securityFlags: { type: [String], default: [] },
    aiProvider: { type: aiProviderSchema, default: () => ({}) },
  },
  {
    timestamps: true,
    collection: 'job_analyses',
  }
);

jobAnalysisSchema.index({ userId: 1, createdAt: -1 }, { name: 'idx_job_analysis_user_recent' });

export function toPublicJobAnalysis(doc) {
  const jobInfo = doc.jobInfo || {};
  const matching = doc.matching || {};
  const counts = matching.counts || {};
  const meta = doc.profileSnapshotMeta || {};
  const ai = doc.aiProvider || {};

  return {
    id: String(doc._id),
    sourceUrl: doc.sourceUrl || null,
    sourceDomain: doc.sourceDomain || null,
    jobInfo: {
      jobTitle: jobInfo.jobTitle || '',
      companyName: jobInfo.companyName || '',
      location: jobInfo.location || '',
      employmentType: jobInfo.employmentType || '',
      experienceRequirements: jobInfo.experienceRequirements || '',
      responsibilities: Array.isArray(jobInfo.responsibilities) ? [...jobInfo.responsibilities] : [],
      requiredSkills: Array.isArray(jobInfo.requiredSkills) ? [...jobInfo.requiredSkills] : [],
      preferredSkills: Array.isArray(jobInfo.preferredSkills) ? [...jobInfo.preferredSkills] : [],
    },
    rawDescriptionExcerpt: doc.rawDescriptionExcerpt || '',
    descriptionLength: doc.descriptionLength || 0,
    profileSnapshotMeta: {
      hasProfile: Boolean(meta.hasProfile),
      hasResume: Boolean(meta.hasResume),
      resumeFileName: meta.resumeFileName || null,
      profileUpdatedAt: meta.profileUpdatedAt ? new Date(meta.profileUpdatedAt).toISOString() : null,
    },
    matching: {
      overallFitLevel: matching.overallFitLevel || JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA,
      overallSummary: matching.overallSummary || '',
      matchingSkills: Array.isArray(matching.matchingSkills)
        ? matching.matchingSkills.map((s) => ({
            skill: s.skill,
            priority: s.priority,
            matchLevel: s.matchLevel,
            evidenceSource: s.evidenceSource || '',
            evidenceDetail: s.evidenceDetail || '',
          }))
        : [],
      missingSkills: Array.isArray(matching.missingSkills)
        ? matching.missingSkills.map((s) => ({
            skill: s.skill,
            priority: s.priority,
            note: s.note || '',
          }))
        : [],
      relevantExperience: Array.isArray(matching.relevantExperience)
        ? matching.relevantExperience.map((e) => ({
            area: e.area,
            evidenceSource: e.evidenceSource || '',
            relevance: e.relevance || '',
          }))
        : [],
      strengths: Array.isArray(matching.strengths) ? [...matching.strengths] : [],
      gaps: Array.isArray(matching.gaps) ? [...matching.gaps] : [],
      counts: {
        mandatoryMatched: counts.mandatoryMatched || 0,
        mandatoryPartial: counts.mandatoryPartial || 0,
        mandatoryMissing: counts.mandatoryMissing || 0,
        preferredMatched: counts.preferredMatched || 0,
        preferredPartial: counts.preferredPartial || 0,
        preferredMissing: counts.preferredMissing || 0,
      },
    },
    securityFlags: Array.isArray(doc.securityFlags) ? [...doc.securityFlags] : [],
    aiProvider: {
      provider: ai.provider || 'gemini',
      model: ai.model || '',
    },
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export function toPublicJobAnalysisSummary(doc) {
  const jobInfo = doc.jobInfo || {};
  const matching = doc.matching || {};
  const counts = matching.counts || {};

  return {
    id: String(doc._id),
    jobTitle: jobInfo.jobTitle || 'Untitled role',
    companyName: jobInfo.companyName || '',
    location: jobInfo.location || '',
    sourceDomain: doc.sourceDomain || null,
    overallFitLevel: matching.overallFitLevel || JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA,
    counts: {
      mandatoryMatched: counts.mandatoryMatched || 0,
      mandatoryPartial: counts.mandatoryPartial || 0,
      mandatoryMissing: counts.mandatoryMissing || 0,
      preferredMatched: counts.preferredMatched || 0,
      preferredPartial: counts.preferredPartial || 0,
      preferredMissing: counts.preferredMissing || 0,
    },
    securityFlags: Array.isArray(doc.securityFlags) ? [...doc.securityFlags] : [],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export const JobAnalysis =
  mongoose.models.JobAnalysis || mongoose.model('JobAnalysis', jobAnalysisSchema);
