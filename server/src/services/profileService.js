import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { DATA_ORIGINS, SKILL_CATEGORIES } from '../../../shared/constants.js';
import {
  ProfessionalProfile,
  createEmptyProfileData,
  encodeFieldOrigins,
  toPublicProfile,
} from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import {
  applyResumeSyncDecisions,
  buildResumeComparison,
} from './profileSyncService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function dedupeStrings(items) {
  const seen = new Set();
  const out = [];
  for (const item of items || []) {
    const cleaned = String(item || '').trim().replace(/\s+/g, ' ');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function normalizeEntriesWithIds(entries, existingEntries = []) {
  const existingSourceMap = new Map(
    (existingEntries || []).map((entry) => [String(entry.id), entry.source])
  );

  return (entries || []).map((entry) => {
    const id = entry.id && String(entry.id).trim() ? String(entry.id).trim() : crypto.randomUUID();
    const preservedSource = entry.source || existingSourceMap.get(id) || DATA_ORIGINS.MANUAL;
    const normalized = {
      ...entry,
      id,
      source: preservedSource,
    };

    if (Array.isArray(normalized.responsibilities)) {
      normalized.responsibilities = dedupeStrings(normalized.responsibilities);
    }
    if (Array.isArray(normalized.technologies)) {
      normalized.technologies = dedupeStrings(normalized.technologies);
    }

    return normalized;
  });
}

function serializeProfileState(doc) {
  return doc ? toPublicProfile(doc) : createEmptyProfileData();
}

export async function getProfile(
  { userId },
  { ProfileModel = ProfessionalProfile } = {}
) {
  assertDatabaseConnected();

  const existing = await ProfileModel.findOne({ userId }).lean();
  return {
    exists: Boolean(existing),
    profile: existing ? toPublicProfile(existing) : createEmptyProfileData(),
  };
}

/**
 * Merges only the sections present in `patch` into the user's profile.
 * Saving one section never erases other sections. Tracks manual edits in fieldOrigins.
 */
export async function updateProfile(
  { userId, patch },
  { ProfileModel = ProfessionalProfile, now = new Date() } = {}
) {
  assertDatabaseConnected();

  const existingDoc = await ProfileModel.findOne({ userId }).lean();
  const base = serializeProfileState(existingDoc);
  const nextOrigins = { ...(base.fieldOrigins || {}) };

  const nextState = {
    personal: { ...base.personal },
    links: { ...base.links },
    summary: base.summary,
    skills: {
      technical: [...base.skills.technical],
      programming: [...base.skills.programming],
      frameworks: [...base.skills.frameworks],
      tools: [...base.skills.tools],
      databases: [...base.skills.databases],
    },
    education: [...base.education],
    experience: [...base.experience],
    internships: [...base.internships],
    projects: [...base.projects],
    certifications: [...base.certifications],
    achievements: [...base.achievements],
    languages: [...base.languages],
  };

  if (patch.personal) {
    for (const field of ['fullName', 'email', 'phone', 'location']) {
      if (patch.personal[field] !== undefined) {
        const nextVal = String(patch.personal[field]).trim();
        if (nextVal !== nextState.personal[field]) {
          nextState.personal[field] = nextVal;
          if (nextVal) {
            nextOrigins[`personal.${field}`] = DATA_ORIGINS.MANUAL;
          } else {
            delete nextOrigins[`personal.${field}`];
          }
        }
      }
    }
  }

  if (patch.links) {
    for (const field of ['linkedin', 'github', 'portfolio', 'otherWebsite']) {
      if (patch.links[field] !== undefined) {
        const nextVal = String(patch.links[field]).trim();
        if (nextVal !== nextState.links[field]) {
          nextState.links[field] = nextVal;
          if (nextVal) {
            nextOrigins[`links.${field}`] = DATA_ORIGINS.MANUAL;
          } else {
            delete nextOrigins[`links.${field}`];
          }
        }
      }
    }
  }

  if (patch.summary !== undefined) {
    const nextSummary = String(patch.summary).trim();
    if (nextSummary !== nextState.summary) {
      nextState.summary = nextSummary;
      if (nextSummary) {
        nextOrigins.summary = DATA_ORIGINS.MANUAL;
      } else {
        delete nextOrigins.summary;
      }
    }
  }

  if (patch.skills) {
    for (const category of SKILL_CATEGORIES) {
      if (patch.skills[category] !== undefined) {
        nextState.skills[category] = dedupeStrings(patch.skills[category]);
      }
    }
  }

  const repeatableSections = [
    'education',
    'experience',
    'internships',
    'projects',
    'certifications',
    'achievements',
    'languages',
  ];

  for (const sectionKey of repeatableSections) {
    if (patch[sectionKey] !== undefined) {
      nextState[sectionKey] = normalizeEntriesWithIds(patch[sectionKey], base[sectionKey]);
    }
  }

  const saved = await ProfileModel.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        ...nextState,
        fieldOrigins: encodeFieldOrigins(nextOrigins),
      },
    },
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return {
    profile: toPublicProfile(saved),
  };
}

export async function getResumeProfileComparison(
  { userId },
  { ProfileModel = ProfessionalProfile, ResumeModel = Resume } = {}
) {
  assertDatabaseConnected();

  const [resume, existingProfile] = await Promise.all([
    ResumeModel.findOne({ userId }).lean(),
    ProfileModel.findOne({ userId }).lean(),
  ]);

  if (!resume) {
    throw new AppError(404, 'Upload a resume first before comparing with your profile.', {
      code: 'RESUME_NOT_FOUND',
    });
  }

  const profileState = serializeProfileState(existingProfile);
  const { changes, summary } = buildResumeComparison({
    profileDoc: profileState,
    resumeParsedData: resume.parsedData || {},
  });

  return {
    resume: {
      id: String(resume._id),
      originalFileName: resume.originalFileName,
      uploadedAt: resume.uploadedAt ? new Date(resume.uploadedAt).toISOString() : null,
      parsedAt: resume.parsedAt ? new Date(resume.parsedAt).toISOString() : null,
    },
    changes,
    summary,
  };
}

export async function syncProfileFromResume(
  { userId, decisions },
  { ProfileModel = ProfessionalProfile, ResumeModel = Resume, now = new Date() } = {}
) {
  assertDatabaseConnected();

  const [resume, existingProfile] = await Promise.all([
    ResumeModel.findOne({ userId }).lean(),
    ProfileModel.findOne({ userId }).lean(),
  ]);

  if (!resume) {
    throw new AppError(404, 'Upload a resume first before syncing to your profile.', {
      code: 'RESUME_NOT_FOUND',
    });
  }

  const profileState = serializeProfileState(existingProfile);
  const { nextProfile, appliedCount, rejectedCount } = applyResumeSyncDecisions({
    profileState,
    resumeParsedData: resume.parsedData || {},
    decisions,
  });

  const saved = await ProfileModel.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        personal: nextProfile.personal,
        links: nextProfile.links,
        summary: nextProfile.summary,
        skills: nextProfile.skills,
        education: nextProfile.education,
        experience: nextProfile.experience,
        internships: nextProfile.internships,
        projects: nextProfile.projects,
        certifications: nextProfile.certifications,
        achievements: nextProfile.achievements,
        languages: nextProfile.languages,
        fieldOrigins: encodeFieldOrigins(nextProfile.fieldOrigins),
        lastSyncedResumeId: resume._id,
        lastSyncedAt: now,
      },
    },
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return {
    appliedCount,
    rejectedCount,
    profile: toPublicProfile(saved),
  };
}
