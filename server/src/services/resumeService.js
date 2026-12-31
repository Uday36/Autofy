import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { DATA_ORIGINS, RESUME_STATUS } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume, toPublicParsedResume, toPublicResume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import {
  extractTextFromResumeBuffer,
  validateResumeUpload,
} from './documentExtractorService.js';
import { mapResumeToProfileDraft } from './profileSyncService.js';
import { parseResumeText } from './resumeParserService.js';
import {
  deleteResumeFile,
  isGridFsStorageKey,
  isR2StorageKey,
  openResumeReadStream,
  saveResumeFile,
} from './storageService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

/**
 * Safely refreshes ONLY resume-derived (`source === 'resume'`) fields and entries
 * when a user uploads a new resume. Strictly NEVER modifies manual or user-confirmed
 * profile values, and NEVER touches AnswerMemory.
 */
export async function refreshResumeDerivedProfile(
  { userId, parsedData },
  { ProfileModel = ProfessionalProfile } = {}
) {
  const hasNativeConn = ProfileModel === ProfessionalProfile ? Boolean(mongoose.connection.db) : true;
  if (!userId || !parsedData || mongoose.connection.readyState !== 1 || !hasNativeConn) {
    return { ok: false, skipped: true };
  }

  const profileDoc = await ProfileModel.findOne({ userId });
  if (!profileDoc) {
    return { ok: false, skipped: true };
  }

  const draft = mapResumeToProfileDraft(parsedData);
  const origins =
    profileDoc.fieldOrigins instanceof Map
      ? Object.fromEntries(profileDoc.fieldOrigins.entries())
      : { ...(profileDoc.fieldOrigins || {}) };

  const isManualOrConfirmed = (origin) =>
    origin === DATA_ORIGINS.MANUAL || origin === DATA_ORIGINS.USER_CONFIRMED;

  let updated = false;

  const scalarUpdates = [
    ['personal.fullName', ['personal', 'fullName'], draft.personal.fullName],
    ['personal.email', ['personal', 'email'], draft.personal.email],
    ['personal.phone', ['personal', 'phone'], draft.personal.phone],
    ['personal.location', ['personal', 'location'], draft.personal.location],
    ['links.linkedin', ['links', 'linkedin'], draft.links.linkedin],
    ['links.github', ['links', 'github'], draft.links.github],
    ['links.portfolio', ['links', 'portfolio'], draft.links.portfolio],
    ['summary', ['summary'], draft.summary],
  ];

  for (const [originKey, pathParts, nextVal] of scalarUpdates) {
    if (!nextVal) continue;
    const currentOrigin = origins[originKey];
    const currentVal =
      pathParts.length === 1
        ? profileDoc[pathParts[0]] || ''
        : profileDoc[pathParts[0]]?.[pathParts[1]] || '';

    // Refresh if empty OR explicitly resume-derived. NEVER overwrite manual / user_confirmed!
    if (!String(currentVal).trim() || currentOrigin === DATA_ORIGINS.RESUME) {
      if (String(currentVal).trim() !== String(nextVal).trim()) {
        if (pathParts.length === 1) {
          profileDoc[pathParts[0]] = nextVal;
        } else {
          if (!profileDoc[pathParts[0]]) profileDoc[pathParts[0]] = {};
          profileDoc[pathParts[0]][pathParts[1]] = nextVal;
        }
        origins[originKey] = DATA_ORIGINS.RESUME;
        updated = true;
      }
    }
  }

  // Replace ONLY entries marked source === 'resume', preserving all manual & user_confirmed entries!
  const sectionKeys = ['education', 'experience', 'internships', 'projects', 'certifications', 'achievements', 'languages'];
  for (const key of sectionKeys) {
    const existingList = Array.isArray(profileDoc[key]) ? profileDoc[key] : [];
    const preservedUserEntries = existingList.filter((entry) => isManualOrConfirmed(entry?.source));
    const newResumeEntries = (draft[key] || []).map((entry) => {
      const { _display, ...clean } = entry;
      return {
        ...clean,
        id: crypto.randomUUID(),
        source: DATA_ORIGINS.RESUME,
      };
    });
    const hadResumeEntries = existingList.some((entry) => entry?.source === DATA_ORIGINS.RESUME);
    if (hadResumeEntries || (preservedUserEntries.length === 0 && newResumeEntries.length > 0)) {
      profileDoc[key] = [...preservedUserEntries, ...newResumeEntries];
      updated = true;
    }
  }

  // Also refresh resume-derived technical skills when empty or explicitly resume-sourced.
  // Never overwrite manual or user_confirmed skill edits.
  const nextResumeSkills = Array.isArray(draft.skills?.technical) ? draft.skills.technical : [];
  const currentTechSkills = Array.isArray(profileDoc.skills?.technical) ? profileDoc.skills.technical : [];
  const skillsOrigin = origins['skills.technical'];
  if (
    nextResumeSkills.length > 0 &&
    (currentTechSkills.length === 0 || skillsOrigin === DATA_ORIGINS.RESUME)
  ) {
    if (!profileDoc.skills) profileDoc.skills = {};
    const prevKey = currentTechSkills.join('|').toLowerCase();
    const nextKey = nextResumeSkills.join('|').toLowerCase();
    if (prevKey !== nextKey) {
      profileDoc.skills.technical = nextResumeSkills;
      origins['skills.technical'] = DATA_ORIGINS.RESUME;
      updated = true;
    }
  }

  if (updated) {
    profileDoc.fieldOrigins = origins;
    if (typeof profileDoc.save === 'function') {
      await profileDoc.save();
    } else if (typeof ProfileModel.updateOne === 'function') {
      await ProfileModel.updateOne({ userId }, { $set: profileDoc });
    }
  }

  return { ok: true, updated };
}

export async function uploadOrReplaceResume(
  { userId, file },
  {
    config = env,
    ResumeModel = Resume,
    ProfileModel = ProfessionalProfile,
    extractText = extractTextFromResumeBuffer,
    parseText = parseResumeText,
    saveFile = saveResumeFile,
    deleteFile = deleteResumeFile,
    now = new Date(),
  } = {}
) {
  assertDatabaseConnected();

  if (!file || !file.buffer) {
    throw new AppError(400, 'Please attach a PDF or DOCX resume file under field "resume".', {
      code: 'FILE_REQUIRED',
    });
  }

  // 1. Validate extension, MIME type, size, and binary magic bytes before touching disk or DB.
  const validated = validateResumeUpload({
    originalName: file.originalname,
    mimeType: file.mimetype,
    buffer: file.buffer,
    maxBytes: config.resumeMaxFileSizeBytes,
  });

  // 2. Extract and parse before replacing any existing resume so failures never destroy user data.
  const rawText = await extractText({
    buffer: file.buffer,
    fileExtension: validated.fileExtension,
  });
  const { parsedData, missingFields } = parseText(rawText);

  // Guard: never overwrite a populated existing resume with an empty/unreadable parse.
  const existingForGuard = await ResumeModel.findOne({ userId }).select('+storedFileKey');
  const existingHasStructured = Boolean(
    existingForGuard?.parsedData?.fullName ||
      existingForGuard?.parsedData?.skills?.length ||
      existingForGuard?.parsedData?.projects?.length ||
      existingForGuard?.parsedData?.experience?.length ||
      existingForGuard?.parsedData?.education?.length
  );
  const newHasStructured = Boolean(
    parsedData?.fullName ||
      parsedData?.skills?.length ||
      parsedData?.projects?.length ||
      parsedData?.experience?.length ||
      parsedData?.education?.length
  );
  if (existingHasStructured && !newHasStructured) {
    throw new AppError(
      422,
      'Could not extract usable details from the uploaded file. Your previous resume was kept unchanged.',
      { code: 'RESUME_PARSE_EMPTY' }
    );
  }

  // 3. Persist binary file in private storage (never Base64 in MongoDB).
  const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');
  const storageOpts = {
    baseDir: config.resumeStorageDir,
    config,
    r2Config: config.r2,
  };
  const { storageKey } = await saveFile(
    {
      userId,
      extension: validated.fileExtension,
      buffer: file.buffer,
    },
    storageOpts
  );

  // 4. Upsert metadata + parsed content atomically; clean up old file only after DB success.
  let previousStorageKey = null;
  let savedResume;

  try {
    const existing = await ResumeModel.findOne({ userId }).select('+storedFileKey');
    previousStorageKey = existing?.storedFileKey || null;

    savedResume = await ResumeModel.findOneAndUpdate(
      { userId },
      {
        $set: {
          userId,
          originalFileName: validated.originalFileName,
          storedFileKey: storageKey,
          mimeType: validated.mimeType,
          fileExtension: validated.fileExtension,
          fileSizeBytes: file.buffer.length,
          sha256,
          parsingStatus: RESUME_STATUS.PARSED,
          parsingError: null,
          rawText,
          parsedData,
          missingFields,
          uploadedAt: now,
          parsedAt: now,
        },
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );
  } catch (error) {
    try {
      await deleteFile(storageKey, storageOpts);
    } catch {
      console.warn('[resume] Failed to clean up newly uploaded file after database error.');
    }
    throw error;
  }

  if (previousStorageKey && previousStorageKey !== storageKey) {
    try {
      await deleteFile(previousStorageKey, storageOpts);
    } catch {
      console.warn('[resume] Failed to remove replaced resume file during cleanup.');
    }
  }

  // Safely refresh resume-derived profile fields without touching manual edits or Answer Memory.
  let profileRefreshed = false;
  try {
    const refreshRes = await refreshResumeDerivedProfile({ userId, parsedData }, { ProfileModel });
    profileRefreshed = Boolean(refreshRes?.updated);
  } catch {
    console.warn('[resume] Failed to refresh resume-derived profile fields after upload.');
  }

  return {
    replaced: Boolean(previousStorageKey),
    profileRefreshed,
    resumeVersion: savedResume?.uploadedAt ? new Date(savedResume.uploadedAt).toISOString() : now.toISOString(),
    resume: toPublicResume(savedResume),
  };
}

export async function getCurrentResume({ userId }, { ResumeModel = Resume, config = env } = {}) {
  assertDatabaseConnected();

  const resume = await ResumeModel.findOne({ userId }).select('+storedFileKey').lean();
  if (!resume) {
    return { resume: null };
  }
  const key = String(resume.storedFileKey || '');
  const storageProvider = isGridFsStorageKey(key)
    ? 'gridfs'
    : isR2StorageKey(key)
      ? 'r2'
      : 'local';
  const storageAvailableInProd = storageProvider === 'gridfs' || storageProvider === 'r2';
  const { storedFileKey: _omitted, ...safeResume } = resume;
  return {
    resume: {
      ...toPublicResume(safeResume),
      storageProvider,
      storageAvailableInProd,
      ...(config?.isProduction && !storageAvailableInProd
        ? {
            storageWarning:
              'This resume references local disk storage and is unavailable on Render. Re-upload it once so it is saved in MongoDB GridFS.',
          }
        : {}),
    },
  };
}

export async function getCurrentParsedResume({ userId }, { ResumeModel = Resume } = {}) {
  assertDatabaseConnected();

  const resume = await ResumeModel.findOne({ userId }).lean();
  if (!resume) {
    throw new AppError(404, 'No resume has been uploaded yet.', {
      code: 'RESUME_NOT_FOUND',
    });
  }

  return toPublicParsedResume(resume);
}

export async function getCurrentResumeDownload(
  { userId },
  {
    config = env,
    ResumeModel = Resume,
    openStream = openResumeReadStream,
  } = {}
) {
  assertDatabaseConnected();

  const resume = await ResumeModel.findOne({ userId }).select('+storedFileKey').lean();
  if (!resume) {
    throw new AppError(404, 'No resume has been uploaded yet.', {
      code: 'RESUME_NOT_FOUND',
    });
  }

  const stream = await openStream(resume.storedFileKey, {
    baseDir: config.resumeStorageDir,
    config,
    r2Config: config.r2,
  });

  return {
    stream,
    originalFileName: resume.originalFileName,
    mimeType: resume.mimeType,
    fileSizeBytes: resume.fileSizeBytes,
  };
}

export async function deleteCurrentResume(
  { userId },
  {
    config = env,
    ResumeModel = Resume,
    deleteFile = deleteResumeFile,
  } = {}
) {
  assertDatabaseConnected();

  const deleted = await ResumeModel.findOneAndDelete({ userId }).select('+storedFileKey').lean();
  if (!deleted) {
    throw new AppError(404, 'No resume found to delete.', {
      code: 'RESUME_NOT_FOUND',
    });
  }

  try {
    await deleteFile(deleted.storedFileKey, {
      baseDir: config.resumeStorageDir,
      config,
      r2Config: config.r2,
    });
  } catch {
    console.warn('[resume] Failed to remove stored resume file after database deletion.');
  }

  return {
    ok: true,
    message: 'Resume deleted successfully.',
  };
}
