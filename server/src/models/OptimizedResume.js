import mongoose from 'mongoose';

export const DEFAULT_RESUME_SECTION_ORDER = [
  'summary',
  'skills',
  'experience',
  'internships',
  'projects',
  'education',
  'certifications',
  'achievements',
  'languages',
];

const linksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, default: '', trim: true, maxlength: 300 },
    github: { type: String, default: '', trim: true, maxlength: 300 },
    portfolio: { type: String, default: '', trim: true, maxlength: 300 },
    otherWebsite: { type: String, default: '', trim: true, maxlength: 300 },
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

const experienceItemSchema = new mongoose.Schema(
  {
    company: { type: String, default: '', trim: true, maxlength: 200 },
    jobTitle: { type: String, default: '', trim: true, maxlength: 160 },
    location: { type: String, default: '', trim: true, maxlength: 160 },
    startDate: { type: String, default: '', trim: true, maxlength: 40 },
    endDate: { type: String, default: '', trim: true, maxlength: 40 },
    bullets: { type: [String], default: [] },
  },
  { _id: false }
);

const projectItemSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true, maxlength: 160 },
    description: { type: String, default: '', trim: true, maxlength: 1200 },
    technologies: { type: [String], default: [] },
    url: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const educationItemSchema = new mongoose.Schema(
  {
    institution: { type: String, default: '', trim: true, maxlength: 200 },
    degree: { type: String, default: '', trim: true, maxlength: 160 },
    field: { type: String, default: '', trim: true, maxlength: 160 },
    startYear: { type: String, default: '', trim: true, maxlength: 16 },
    endYear: { type: String, default: '', trim: true, maxlength: 16 },
    grade: { type: String, default: '', trim: true, maxlength: 40 },
  },
  { _id: false }
);

const certificationItemSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true, maxlength: 200 },
    issuer: { type: String, default: '', trim: true, maxlength: 160 },
    date: { type: String, default: '', trim: true, maxlength: 40 },
  },
  { _id: false }
);

const achievementItemSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true, maxlength: 240 },
    description: { type: String, default: '', trim: true, maxlength: 600 },
    date: { type: String, default: '', trim: true, maxlength: 40 },
  },
  { _id: false }
);

const languageItemSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true, maxlength: 80 },
    proficiency: { type: String, default: '', trim: true, maxlength: 40 },
  },
  { _id: false }
);

const resumeContentSchema = new mongoose.Schema(
  {
    contact: { type: contactSchema, default: () => ({}) },
    sectionOrder: {
      type: [String],
      default: () => [...DEFAULT_RESUME_SECTION_ORDER],
    },
    summary: { type: String, default: '', trim: true, maxlength: 1500 },
    skills: { type: [String], default: [] },
    experience: { type: [experienceItemSchema], default: [] },
    internships: { type: [experienceItemSchema], default: [] },
    projects: { type: [projectItemSchema], default: [] },
    education: { type: [educationItemSchema], default: [] },
    certifications: { type: [certificationItemSchema], default: [] },
    achievements: { type: [achievementItemSchema], default: [] },
    languages: { type: [languageItemSchema], default: [] },
  },
  { _id: false }
);

const optimizationChangeSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, required: true, trim: true, maxlength: 300 },
    reason: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const optimizedResumeSchema = new mongoose.Schema(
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
    title: { type: String, default: 'Optimized Resume', trim: true, maxlength: 180 },
    jobContext: {
      jobTitle: { type: String, default: '', trim: true, maxlength: 180 },
      companyName: { type: String, default: '', trim: true, maxlength: 180 },
      location: { type: String, default: '', trim: true, maxlength: 180 },
    },
    sourceMeta: {
      hasProfile: { type: Boolean, default: false },
      hasResume: { type: Boolean, default: false },
      originalResumeFileName: { type: String, default: null, trim: true, maxlength: 180 },
      profileUpdatedAt: { type: Date, default: null },
    },
    resumeContent: { type: resumeContentSchema, default: () => ({}) },
    changes: { type: [optimizationChangeSchema], default: [] },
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
    collection: 'optimized_resumes',
  }
);

optimizedResumeSchema.index(
  { userId: 1, createdAt: -1 },
  { name: 'idx_optimized_resume_user_recent' }
);
optimizedResumeSchema.index(
  { userId: 1, jobAnalysisId: 1 },
  { name: 'idx_optimized_resume_user_job' }
);

function serializeResumeContent(content = {}) {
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
        otherWebsite: links.otherWebsite || '',
      },
    },
    sectionOrder: Array.isArray(content.sectionOrder) && content.sectionOrder.length > 0
      ? [...content.sectionOrder]
      : [...DEFAULT_RESUME_SECTION_ORDER],
    summary: content.summary || '',
    skills: Array.isArray(content.skills) ? [...content.skills] : [],
    experience: Array.isArray(content.experience)
      ? content.experience.map((e) => ({
          company: e.company || '',
          jobTitle: e.jobTitle || '',
          location: e.location || '',
          startDate: e.startDate || '',
          endDate: e.endDate || '',
          bullets: Array.isArray(e.bullets) ? [...e.bullets] : [],
        }))
      : [],
    internships: Array.isArray(content.internships)
      ? content.internships.map((e) => ({
          company: e.company || '',
          jobTitle: e.jobTitle || '',
          location: e.location || '',
          startDate: e.startDate || '',
          endDate: e.endDate || '',
          bullets: Array.isArray(e.bullets) ? [...e.bullets] : [],
        }))
      : [],
    projects: Array.isArray(content.projects)
      ? content.projects.map((p) => ({
          name: p.name || '',
          description: p.description || '',
          technologies: Array.isArray(p.technologies) ? [...p.technologies] : [],
          url: p.url || '',
        }))
      : [],
    education: Array.isArray(content.education)
      ? content.education.map((ed) => ({
          institution: ed.institution || '',
          degree: ed.degree || '',
          field: ed.field || '',
          startYear: ed.startYear || '',
          endYear: ed.endYear || '',
          grade: ed.grade || '',
        }))
      : [],
    certifications: Array.isArray(content.certifications)
      ? content.certifications.map((c) => ({
          name: c.name || '',
          issuer: c.issuer || '',
          date: c.date || '',
        }))
      : [],
    achievements: Array.isArray(content.achievements)
      ? content.achievements.map((a) => ({
          title: a.title || '',
          description: a.description || '',
          date: a.date || '',
        }))
      : [],
    languages: Array.isArray(content.languages)
      ? content.languages.map((l) => ({
          name: l.name || '',
          proficiency: l.proficiency || '',
        }))
      : [],
  };
}

export function toPublicOptimizedResume(doc) {
  const jobContext = doc.jobContext || {};
  const sourceMeta = doc.sourceMeta || {};
  const ai = doc.aiProvider || {};

  return {
    id: String(doc._id),
    jobAnalysisId: String(doc.jobAnalysisId),
    title: doc.title || 'Optimized Resume',
    jobContext: {
      jobTitle: jobContext.jobTitle || '',
      companyName: jobContext.companyName || '',
      location: jobContext.location || '',
    },
    sourceMeta: {
      hasProfile: Boolean(sourceMeta.hasProfile),
      hasResume: Boolean(sourceMeta.hasResume),
      originalResumeFileName: sourceMeta.originalResumeFileName || null,
      profileUpdatedAt: sourceMeta.profileUpdatedAt
        ? new Date(sourceMeta.profileUpdatedAt).toISOString()
        : null,
    },
    resumeContent: serializeResumeContent(doc.resumeContent),
    changes: Array.isArray(doc.changes)
      ? doc.changes.map((c) => ({
          section: c.section || '',
          description: c.description || '',
          reason: c.reason || '',
        }))
      : [],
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

export function toPublicOptimizedResumeSummary(doc) {
  const jobContext = doc.jobContext || {};
  return {
    id: String(doc._id),
    jobAnalysisId: String(doc.jobAnalysisId),
    title: doc.title || 'Optimized Resume',
    jobTitle: jobContext.jobTitle || '',
    companyName: jobContext.companyName || '',
    location: jobContext.location || '',
    changesCount: Array.isArray(doc.changes) ? doc.changes.length : 0,
    warningsCount: Array.isArray(doc.warnings) ? doc.warnings.length : 0,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export const OptimizedResume =
  mongoose.models.OptimizedResume || mongoose.model('OptimizedResume', optimizedResumeSchema);
