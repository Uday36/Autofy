import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { DATA_ORIGINS } from '../../../shared/constants.js';

const ORIGIN_VALUES = Object.values(DATA_ORIGINS);

const makeId = () => crypto.randomUUID();

const personalSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', trim: true, maxlength: 120 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    location: { type: String, default: '', trim: true, maxlength: 160 },
  },
  { _id: false }
);

const linksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, default: '', trim: true, maxlength: 300 },
    github: { type: String, default: '', trim: true, maxlength: 300 },
    portfolio: { type: String, default: '', trim: true, maxlength: 300 },
    otherWebsite: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const skillsSchema = new mongoose.Schema(
  {
    technical: { type: [String], default: [] },
    programming: { type: [String], default: [] },
    frameworks: { type: [String], default: [] },
    tools: { type: [String], default: [] },
    databases: { type: [String], default: [] },
  },
  { _id: false }
);

const educationEntrySchema = new mongoose.Schema(
  {
    id: { type: String, default: makeId, required: true },
    institution: { type: String, default: '', trim: true, maxlength: 200 },
    degree: { type: String, default: '', trim: true, maxlength: 160 },
    field: { type: String, default: '', trim: true, maxlength: 160 },
    startYear: { type: String, default: '', trim: true, maxlength: 16 },
    endYear: { type: String, default: '', trim: true, maxlength: 16 },
    grade: { type: String, default: '', trim: true, maxlength: 40 },
    source: { type: String, enum: ORIGIN_VALUES, default: DATA_ORIGINS.MANUAL },
  },
  { _id: false }
);

const experienceEntrySchema = new mongoose.Schema(
  {
    id: { type: String, default: makeId, required: true },
    company: { type: String, default: '', trim: true, maxlength: 200 },
    jobTitle: { type: String, default: '', trim: true, maxlength: 160 },
    employmentType: { type: String, default: '', trim: true, maxlength: 60 },
    location: { type: String, default: '', trim: true, maxlength: 160 },
    startDate: { type: String, default: '', trim: true, maxlength: 40 },
    endDate: { type: String, default: '', trim: true, maxlength: 40 },
    current: { type: Boolean, default: false },
    responsibilities: { type: [String], default: [] },
    source: { type: String, enum: ORIGIN_VALUES, default: DATA_ORIGINS.MANUAL },
  },
  { _id: false }
);

const projectEntrySchema = new mongoose.Schema(
  {
    id: { type: String, default: makeId, required: true },
    name: { type: String, default: '', trim: true, maxlength: 160 },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    technologies: { type: [String], default: [] },
    projectUrl: { type: String, default: '', trim: true, maxlength: 300 },
    githubUrl: { type: String, default: '', trim: true, maxlength: 300 },
    source: { type: String, enum: ORIGIN_VALUES, default: DATA_ORIGINS.MANUAL },
  },
  { _id: false }
);

const certificationEntrySchema = new mongoose.Schema(
  {
    id: { type: String, default: makeId, required: true },
    name: { type: String, default: '', trim: true, maxlength: 200 },
    issuer: { type: String, default: '', trim: true, maxlength: 160 },
    date: { type: String, default: '', trim: true, maxlength: 40 },
    credentialUrl: { type: String, default: '', trim: true, maxlength: 300 },
    source: { type: String, enum: ORIGIN_VALUES, default: DATA_ORIGINS.MANUAL },
  },
  { _id: false }
);

const achievementEntrySchema = new mongoose.Schema(
  {
    id: { type: String, default: makeId, required: true },
    title: { type: String, default: '', trim: true, maxlength: 240 },
    description: { type: String, default: '', trim: true, maxlength: 600 },
    date: { type: String, default: '', trim: true, maxlength: 40 },
    source: { type: String, enum: ORIGIN_VALUES, default: DATA_ORIGINS.MANUAL },
  },
  { _id: false }
);

const languageEntrySchema = new mongoose.Schema(
  {
    id: { type: String, default: makeId, required: true },
    name: { type: String, default: '', trim: true, maxlength: 80 },
    proficiency: { type: String, default: '', trim: true, maxlength: 40 },
    source: { type: String, enum: ORIGIN_VALUES, default: DATA_ORIGINS.MANUAL },
  },
  { _id: false }
);

const professionalProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    personal: { type: personalSchema, default: () => ({}) },
    links: { type: linksSchema, default: () => ({}) },
    summary: { type: String, default: '', trim: true, maxlength: 3000 },
    skills: { type: skillsSchema, default: () => ({}) },
    education: { type: [educationEntrySchema], default: [] },
    experience: { type: [experienceEntrySchema], default: [] },
    internships: { type: [experienceEntrySchema], default: [] },
    projects: { type: [projectEntrySchema], default: [] },
    certifications: { type: [certificationEntrySchema], default: [] },
    achievements: { type: [achievementEntrySchema], default: [] },
    languages: { type: [languageEntrySchema], default: [] },
    fieldOrigins: {
      type: Map,
      of: { type: String, enum: ORIGIN_VALUES },
      default: () => new Map(),
    },
    lastSyncedResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'professional_profiles',
  }
);

professionalProfileSchema.index({ userId: 1 }, { unique: true, name: 'unique_profile_user' });

export function createEmptyProfileData() {
  return {
    personal: {
      fullName: '',
      email: '',
      phone: '',
      location: '',
    },
    links: {
      linkedin: '',
      github: '',
      portfolio: '',
      otherWebsite: '',
    },
    summary: '',
    skills: {
      technical: [],
      programming: [],
      frameworks: [],
      tools: [],
      databases: [],
    },
    education: [],
    experience: [],
    internships: [],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
    fieldOrigins: {},
    lastSyncedAt: null,
    updatedAt: null,
  };
}

export function encodeFieldOrigins(rawOrigins) {
  const encoded = {};
  if (!rawOrigins) {
    return encoded;
  }

  const entries =
    rawOrigins instanceof Map ? Array.from(rawOrigins.entries()) : Object.entries(rawOrigins);

  for (const [key, value] of entries) {
    if (!key || !value) continue;
    // MongoDB/Mongoose Map keys cannot contain "." or "$".
    const safeKey = String(key).replace(/\./g, '__').replace(/^\$/, '');
    encoded[safeKey] = value;
  }

  return encoded;
}

export function decodeFieldOrigins(rawOrigins) {
  const decoded = {};
  if (!rawOrigins) {
    return decoded;
  }

  const entries =
    rawOrigins instanceof Map ? Array.from(rawOrigins.entries()) : Object.entries(rawOrigins);

  for (const [key, value] of entries) {
    if (!key || !value) continue;
    const apiKey = String(key).replace(/__/g, '.');
    decoded[apiKey] = value;
  }

  return decoded;
}

export function toPublicProfile(rawDoc) {
  if (!rawDoc) {
    return createEmptyProfileData();
  }

  const doc =
    typeof rawDoc.toObject === 'function' ? rawDoc.toObject({ flattenMaps: true }) : rawDoc;

  return {
    id: doc._id ? String(doc._id) : undefined,
    personal: {
      fullName: doc.personal?.fullName || '',
      email: doc.personal?.email || '',
      phone: doc.personal?.phone || '',
      location: doc.personal?.location || '',
    },
    links: {
      linkedin: doc.links?.linkedin || '',
      github: doc.links?.github || '',
      portfolio: doc.links?.portfolio || '',
      otherWebsite: doc.links?.otherWebsite || '',
    },
    summary: doc.summary || '',
    skills: {
      technical: Array.isArray(doc.skills?.technical) ? [...doc.skills.technical] : [],
      programming: Array.isArray(doc.skills?.programming) ? [...doc.skills.programming] : [],
      frameworks: Array.isArray(doc.skills?.frameworks) ? [...doc.skills.frameworks] : [],
      tools: Array.isArray(doc.skills?.tools) ? [...doc.skills.tools] : [],
      databases: Array.isArray(doc.skills?.databases) ? [...doc.skills.databases] : [],
    },
    education: Array.isArray(doc.education) ? doc.education.map((e) => ({ ...e })) : [],
    experience: Array.isArray(doc.experience)
      ? doc.experience.map((e) => ({
          ...e,
          responsibilities: Array.isArray(e.responsibilities) ? [...e.responsibilities] : [],
        }))
      : [],
    internships: Array.isArray(doc.internships)
      ? doc.internships.map((e) => ({
          ...e,
          responsibilities: Array.isArray(e.responsibilities) ? [...e.responsibilities] : [],
        }))
      : [],
    projects: Array.isArray(doc.projects)
      ? doc.projects.map((p) => ({
          ...p,
          technologies: Array.isArray(p.technologies) ? [...p.technologies] : [],
        }))
      : [],
    certifications: Array.isArray(doc.certifications)
      ? doc.certifications.map((c) => ({ ...c }))
      : [],
    achievements: Array.isArray(doc.achievements)
      ? doc.achievements.map((a) => ({ ...a }))
      : [],
    languages: Array.isArray(doc.languages) ? doc.languages.map((l) => ({ ...l })) : [],
    fieldOrigins: decodeFieldOrigins(doc.fieldOrigins),
    lastSyncedAt: doc.lastSyncedAt ? new Date(doc.lastSyncedAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

export const ProfessionalProfile =
  mongoose.models.ProfessionalProfile ||
  mongoose.model('ProfessionalProfile', professionalProfileSchema);
