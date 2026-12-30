import mongoose from 'mongoose';
import {
  RESUME_ALLOWED_EXTENSIONS,
  RESUME_MIME_TYPES,
  RESUME_STATUS,
} from '../../../shared/constants.js';

const parsedLinksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, default: '', trim: true, maxlength: 300 },
    github: { type: String, default: '', trim: true, maxlength: 300 },
    portfolio: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const parsedDataSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', trim: true, maxlength: 120 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    location: { type: String, default: '', trim: true, maxlength: 160 },
    links: { type: parsedLinksSchema, default: () => ({}) },
    summary: { type: String, default: '', trim: true, maxlength: 2500 },
    skills: { type: [String], default: [] },
    education: { type: [String], default: [] },
    experience: { type: [String], default: [] },
    projects: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    achievements: { type: [String], default: [] },
    languages: { type: [String], default: [] },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    storedFileKey: {
      type: String,
      required: true,
      select: false,
    },
    mimeType: {
      type: String,
      required: true,
      enum: Object.values(RESUME_MIME_TYPES),
    },
    fileExtension: {
      type: String,
      required: true,
      enum: RESUME_ALLOWED_EXTENSIONS,
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    sha256: {
      type: String,
      required: true,
      select: false,
    },
    parsingStatus: {
      type: String,
      enum: Object.values(RESUME_STATUS),
      default: RESUME_STATUS.PROCESSING,
    },
    parsingError: {
      type: String,
      default: null,
      maxlength: 500,
    },
    rawText: {
      type: String,
      default: '',
      select: false,
    },
    parsedData: {
      type: parsedDataSchema,
      default: () => ({}),
    },
    missingFields: {
      type: [String],
      default: [],
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    parsedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'resumes',
  }
);

resumeSchema.index({ userId: 1 }, { unique: true, name: 'unique_resume_user' });
resumeSchema.index({ parsingStatus: 1 }, { name: 'idx_resume_parsing_status' });

function serializeParsedData(parsedData = {}) {
  const links = parsedData.links || {};
  return {
    fullName: parsedData.fullName || '',
    email: parsedData.email || '',
    phone: parsedData.phone || '',
    location: parsedData.location || '',
    links: {
      linkedin: links.linkedin || '',
      github: links.github || '',
      portfolio: links.portfolio || '',
    },
    summary: parsedData.summary || '',
    skills: Array.isArray(parsedData.skills) ? [...parsedData.skills] : [],
    education: Array.isArray(parsedData.education) ? [...parsedData.education] : [],
    experience: Array.isArray(parsedData.experience) ? [...parsedData.experience] : [],
    projects: Array.isArray(parsedData.projects) ? [...parsedData.projects] : [],
    certifications: Array.isArray(parsedData.certifications)
      ? [...parsedData.certifications]
      : [],
    achievements: Array.isArray(parsedData.achievements)
      ? [...parsedData.achievements]
      : [],
    languages: Array.isArray(parsedData.languages) ? [...parsedData.languages] : [],
  };
}

function computeResumeVersion(resume = {}) {
  if (resume.sha256 && typeof resume.sha256 === 'string') {
    return `rv_${resume.sha256.slice(0, 12)}`;
  }
  const ts = resume.uploadedAt ? new Date(resume.uploadedAt).getTime() : 0;
  return ts > 0 ? `rv_${ts}` : 'rv_0';
}

export function toPublicResume(resume) {
  return {
    id: String(resume._id),
    resumeVersion: resume.resumeVersion || computeResumeVersion(resume),
    originalFileName: resume.originalFileName,
    mimeType: resume.mimeType,
    fileExtension: resume.fileExtension,
    fileSizeBytes: resume.fileSizeBytes,
    parsingStatus: resume.parsingStatus,
    parsingError: resume.parsingError || null,
    parsedData: serializeParsedData(resume.parsedData),
    missingFields: Array.isArray(resume.missingFields) ? [...resume.missingFields] : [],
    uploadedAt: resume.uploadedAt ? new Date(resume.uploadedAt).toISOString() : null,
    parsedAt: resume.parsedAt ? new Date(resume.parsedAt).toISOString() : null,
    updatedAt: resume.updatedAt ? new Date(resume.updatedAt).toISOString() : null,
  };
}

export function toPublicParsedResume(resume) {
  return {
    id: String(resume._id),
    resumeVersion: resume.resumeVersion || computeResumeVersion(resume),
    originalFileName: resume.originalFileName,
    parsingStatus: resume.parsingStatus,
    parsedAt: resume.parsedAt ? new Date(resume.parsedAt).toISOString() : null,
    parsedData: serializeParsedData(resume.parsedData),
    missingFields: Array.isArray(resume.missingFields) ? [...resume.missingFields] : [],
  };
}

export const Resume = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
