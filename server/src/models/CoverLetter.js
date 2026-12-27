import mongoose from 'mongoose';

const linksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, default: '', trim: true, maxlength: 300 },
    github: { type: String, default: '', trim: true, maxlength: 300 },
    portfolio: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const contactSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', trim: true, maxlength: 120 },
    email: { type: String, default: '', trim: true, maxlength: 254 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    location: { type: String, default: '', trim: true, maxlength: 160 },
    links: { type: linksSchema, default: () => ({}) },
  },
  { _id: false }
);

const letterContentSchema = new mongoose.Schema(
  {
    contact: { type: contactSchema, default: () => ({}) },
    dateLine: { type: String, default: '', trim: true, maxlength: 60 },
    recipientLine: { type: String, default: 'Hiring Team', trim: true, maxlength: 160 },
    subject: { type: String, default: '', trim: true, maxlength: 200 },
    salutation: { type: String, default: 'Dear Hiring Team,', trim: true, maxlength: 120 },
    paragraphs: { type: [String], default: [] },
    signOff: { type: String, default: 'Sincerely,', trim: true, maxlength: 80 },
    signatureName: { type: String, default: '', trim: true, maxlength: 120 },
  },
  { _id: false }
);

const coverLetterSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    jobAnalysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobAnalysis',
      required: true,
    },
    optimizedResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OptimizedResume',
      default: null,
    },
    title: { type: String, default: 'Cover Letter', trim: true, maxlength: 180 },
    tone: {
      type: String,
      enum: ['professional', 'concise', 'enthusiastic'],
      default: 'professional',
    },
    jobContext: {
      jobTitle: { type: String, default: '', trim: true, maxlength: 180 },
      companyName: { type: String, default: '', trim: true, maxlength: 180 },
      location: { type: String, default: '', trim: true, maxlength: 180 },
    },
    sourceMeta: {
      hasProfile: { type: Boolean, default: false },
      hasResume: { type: Boolean, default: false },
      hasOptimizedResume: { type: Boolean, default: false },
      originalResumeFileName: { type: String, default: null, trim: true, maxlength: 180 },
      optimizedResumeTitle: { type: String, default: null, trim: true, maxlength: 180 },
      profileUpdatedAt: { type: Date, default: null },
    },
    letterContent: { type: letterContentSchema, default: () => ({}) },
    missingInformation: { type: [String], default: [] },
    warnings: { type: [String], default: [] },
    securityFlags: { type: [String], default: [] },
    aiProvider: {
      provider: { type: String, default: 'gemini', trim: true, maxlength: 40 },
      model: { type: String, default: '', trim: true, maxlength: 80 },
    },
  },
  {
    timestamps: true,
    collection: 'cover_letters',
  }
);

coverLetterSchema.index(
  { userId: 1, createdAt: -1 },
  { name: 'idx_cover_letter_user_recent' }
);
coverLetterSchema.index(
  { userId: 1, jobAnalysisId: 1 },
  { name: 'idx_cover_letter_user_job' }
);

function serializeLetterContent(content = {}) {
  const contact = content.contact || {};
  const links = contact.links || {};
  return {
    contact: {
      fullName: contact.fullName || '',
      email: contact.email || '',
      phone: contact.phone || '',
      location: contact.location || '',
      links: {
        linkedin: links.linkedin || '',
        github: links.github || '',
        portfolio: links.portfolio || '',
      },
    },
    dateLine: content.dateLine || '',
    recipientLine: content.recipientLine || 'Hiring Team',
    subject: content.subject || '',
    salutation: content.salutation || 'Dear Hiring Team,',
    paragraphs: Array.isArray(content.paragraphs) ? [...content.paragraphs] : [],
    signOff: content.signOff || 'Sincerely,',
    signatureName: content.signatureName || '',
  };
}

export function toPublicCoverLetter(doc) {
  const jobContext = doc.jobContext || {};
  const sourceMeta = doc.sourceMeta || {};
  const ai = doc.aiProvider || {};

  return {
    id: String(doc._id),
    jobAnalysisId: String(doc.jobAnalysisId),
    optimizedResumeId: doc.optimizedResumeId ? String(doc.optimizedResumeId) : null,
    title: doc.title || 'Cover Letter',
    tone: doc.tone || 'professional',
    jobContext: {
      jobTitle: jobContext.jobTitle || '',
      companyName: jobContext.companyName || '',
      location: jobContext.location || '',
    },
    sourceMeta: {
      hasProfile: Boolean(sourceMeta.hasProfile),
      hasResume: Boolean(sourceMeta.hasResume),
      hasOptimizedResume: Boolean(sourceMeta.hasOptimizedResume),
      originalResumeFileName: sourceMeta.originalResumeFileName || null,
      optimizedResumeTitle: sourceMeta.optimizedResumeTitle || null,
      profileUpdatedAt: sourceMeta.profileUpdatedAt
        ? new Date(sourceMeta.profileUpdatedAt).toISOString()
        : null,
    },
    letterContent: serializeLetterContent(doc.letterContent),
    missingInformation: Array.isArray(doc.missingInformation) ? [...doc.missingInformation] : [],
    warnings: Array.isArray(doc.warnings) ? [...doc.warnings] : [],
    securityFlags: Array.isArray(doc.securityFlags) ? [...doc.securityFlags] : [],
    aiProvider: {
      provider: ai.provider || 'gemini',
      model: ai.model || '',
    },
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export function toPublicCoverLetterSummary(doc) {
  const jobContext = doc.jobContext || {};
  return {
    id: String(doc._id),
    jobAnalysisId: String(doc.jobAnalysisId),
    optimizedResumeId: doc.optimizedResumeId ? String(doc.optimizedResumeId) : null,
    title: doc.title || 'Cover Letter',
    tone: doc.tone || 'professional',
    jobTitle: jobContext.jobTitle || '',
    companyName: jobContext.companyName || '',
    location: jobContext.location || '',
    warningsCount: Array.isArray(doc.warnings) ? doc.warnings.length : 0,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export const CoverLetter =
  mongoose.models.CoverLetter || mongoose.model('CoverLetter', coverLetterSchema);
