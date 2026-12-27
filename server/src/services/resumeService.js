import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { RESUME_STATUS } from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { Resume, toPublicParsedResume, toPublicResume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import {
  extractTextFromResumeBuffer,
  validateResumeUpload,
} from './documentExtractorService.js';
import { parseResumeText } from './resumeParserService.js';
import {
  deleteResumeFile,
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

export async function uploadOrReplaceResume(
  { userId, file },
  {
    config = env,
    ResumeModel = Resume,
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

  return {
    replaced: Boolean(previousStorageKey),
    resume: toPublicResume(savedResume),
  };
}

export async function getCurrentResume({ userId }, { ResumeModel = Resume } = {}) {
  assertDatabaseConnected();

  const resume = await ResumeModel.findOne({ userId }).lean();
  return {
    resume: resume ? toPublicResume(resume) : null,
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
