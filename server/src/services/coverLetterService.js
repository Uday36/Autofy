import mongoose from 'mongoose';
import {
  CoverLetter,
  toPublicCoverLetter,
  toPublicCoverLetterSummary,
} from '../models/CoverLetter.js';
import { JobAnalysis } from '../models/JobAnalysis.js';
import { OptimizedResume } from '../models/OptimizedResume.js';
import { ProfessionalProfile, toPublicProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiCoverLetterGeneration } from './aiProviderService.js';
import { guardCoverLetter } from './coverLetterGuardService.js';
import {
  buildProfessionalDocumentFileName,
  generateCoverLetterPdf,
} from './pdfGeneratorService.js';
import { buildBaselineResumeData } from './resumeOptimizationGuardService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function buildCoverLetterTitle(jobInfo = {}) {
  const parts = [jobInfo.jobTitle, jobInfo.companyName].filter(Boolean);
  if (parts.length === 0) return 'Cover Letter';
  return `${parts.join(' - ')} Cover Letter`.slice(0, 180);
}

async function loadGenerationInputs({
  userId,
  jobAnalysisId,
  optimizedResumeId = null,
  AnalysisModel,
  OptimizedModel,
  ProfileModel,
  ResumeModel,
}) {
  const [analysisDoc, optimizedDoc, profileDoc, resumeDoc] = await Promise.all([
    AnalysisModel.findOne({ _id: jobAnalysisId, userId }).lean(),
    optimizedResumeId
      ? OptimizedModel.findOne({ _id: optimizedResumeId, userId }).lean()
      : Promise.resolve(null),
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
  ]);

  if (!analysisDoc) {
    throw new AppError(404, 'Selected job analysis was not found.', {
      code: 'ANALYSIS_NOT_FOUND',
    });
  }

  if (optimizedResumeId && !optimizedDoc) {
    throw new AppError(404, 'Selected optimized resume was not found.', {
      code: 'OPTIMIZED_RESUME_NOT_FOUND',
    });
  }

  const profileData = profileDoc ? toPublicProfile(profileDoc) : null;
  const resumeParsedData = resumeDoc?.parsedData || null;
  const baseline = buildBaselineResumeData(profileData, resumeParsedData);

  const hasAnyData = Boolean(
    baseline.summary ||
      baseline.skills.length > 0 ||
      baseline.experience.length > 0 ||
      baseline.internships.length > 0 ||
      baseline.projects.length > 0 ||
      baseline.education.length > 0 ||
      optimizedDoc?.resumeContent
  );

  if (!hasAnyData) {
    throw new AppError(
      400,
      'Add information to your Professional Profile or upload a resume before generating a cover letter.',
      { code: 'INSUFFICIENT_PROFILE_DATA' }
    );
  }

  return {
    analysisDoc,
    optimizedDoc,
    profileDoc,
    resumeDoc,
    profileData,
    resumeParsedData,
    baseline,
  };
}

export async function generateCoverLetter(
  { userId, jobAnalysisId, optimizedResumeId = null, tone = 'professional' },
  {
    AnalysisModel = JobAnalysis,
    OptimizedModel = OptimizedResume,
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    CoverLetterModel = CoverLetter,
    aiGenerator = runGeminiCoverLetterGeneration,
  } = {}
) {
  assertDatabaseConnected();

  const inputs = await loadGenerationInputs({
    userId,
    jobAnalysisId,
    optimizedResumeId,
    AnalysisModel,
    OptimizedModel,
    ProfileModel,
    ResumeModel,
  });

  const aiResult = await aiGenerator({
    baseline: inputs.baseline,
    optimizedResumeContent: inputs.optimizedDoc?.resumeContent || null,
    jobAnalysis: inputs.analysisDoc,
    tone,
  });

  const guarded = guardCoverLetter({
    aiOutput: aiResult.coverLetter,
    baseline: inputs.baseline,
    profile: inputs.profileData,
    resumeParsedData: inputs.resumeParsedData,
    optimizedResumeContent: inputs.optimizedDoc?.resumeContent || null,
    jobAnalysis: inputs.analysisDoc,
  });

  const jobInfo = inputs.analysisDoc.jobInfo || {};
  const record = await CoverLetterModel.create({
    userId,
    jobAnalysisId: inputs.analysisDoc._id,
    optimizedResumeId: inputs.optimizedDoc?._id || null,
    title: buildCoverLetterTitle(jobInfo),
    tone,
    jobContext: {
      jobTitle: jobInfo.jobTitle || '',
      companyName: jobInfo.companyName || '',
      location: jobInfo.location || '',
    },
    sourceMeta: {
      hasProfile: Boolean(inputs.profileDoc),
      hasResume: Boolean(inputs.resumeDoc),
      hasOptimizedResume: Boolean(inputs.optimizedDoc),
      originalResumeFileName: inputs.resumeDoc?.originalFileName || null,
      optimizedResumeTitle: inputs.optimizedDoc?.title || null,
      profileUpdatedAt: inputs.profileDoc?.updatedAt || null,
    },
    letterContent: guarded.letterContent,
    missingInformation: guarded.missingInformation,
    warnings: guarded.warnings,
    securityFlags: Array.isArray(inputs.analysisDoc.securityFlags)
      ? [...inputs.analysisDoc.securityFlags]
      : [],
    aiProvider: {
      provider: aiResult.provider || 'gemini',
      model: aiResult.model || '',
    },
  });

  return {
    coverLetter: toPublicCoverLetter(record),
  };
}

export async function regenerateCoverLetter(
  { userId, coverLetterId, tone = null },
  {
    AnalysisModel = JobAnalysis,
    OptimizedModel = OptimizedResume,
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    CoverLetterModel = CoverLetter,
    aiGenerator = runGeminiCoverLetterGeneration,
  } = {}
) {
  assertDatabaseConnected();

  const existing = await CoverLetterModel.findOne({ _id: coverLetterId, userId }).lean();
  if (!existing) {
    throw new AppError(404, 'Cover letter not found.', { code: 'COVER_LETTER_NOT_FOUND' });
  }

  const nextTone = tone || existing.tone || 'professional';
  const inputs = await loadGenerationInputs({
    userId,
    jobAnalysisId: existing.jobAnalysisId,
    optimizedResumeId: existing.optimizedResumeId || null,
    AnalysisModel,
    OptimizedModel,
    ProfileModel,
    ResumeModel,
  });

  const aiResult = await aiGenerator({
    baseline: inputs.baseline,
    optimizedResumeContent: inputs.optimizedDoc?.resumeContent || null,
    jobAnalysis: inputs.analysisDoc,
    tone: nextTone,
  });

  const guarded = guardCoverLetter({
    aiOutput: aiResult.coverLetter,
    baseline: inputs.baseline,
    profile: inputs.profileData,
    resumeParsedData: inputs.resumeParsedData,
    optimizedResumeContent: inputs.optimizedDoc?.resumeContent || null,
    jobAnalysis: inputs.analysisDoc,
  });

  const updated = await CoverLetterModel.findOneAndUpdate(
    { _id: coverLetterId, userId },
    {
      $set: {
        tone: nextTone,
        letterContent: guarded.letterContent,
        missingInformation: guarded.missingInformation,
        warnings: guarded.warnings,
        aiProvider: {
          provider: aiResult.provider || 'gemini',
          model: aiResult.model || '',
        },
      },
    },
    { returnDocument: 'after' }
  ).lean();

  return {
    coverLetter: toPublicCoverLetter(updated),
  };
}

export async function listCoverLetters(
  { userId, jobAnalysisId = null, limit = 20 },
  { CoverLetterModel = CoverLetter } = {}
) {
  assertDatabaseConnected();

  const filter = { userId };
  if (jobAnalysisId) {
    filter.jobAnalysisId = jobAnalysisId;
  }

  const docs = await CoverLetterModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return {
    items: (docs || []).map(toPublicCoverLetterSummary),
  };
}

export async function getCoverLetterById(
  { userId, coverLetterId },
  { CoverLetterModel = CoverLetter } = {}
) {
  assertDatabaseConnected();

  const doc = await CoverLetterModel.findOne({ _id: coverLetterId, userId }).lean();
  if (!doc) {
    throw new AppError(404, 'Cover letter not found.', { code: 'COVER_LETTER_NOT_FOUND' });
  }

  return {
    coverLetter: toPublicCoverLetter(doc),
  };
}

export async function updateCoverLetter(
  { userId, coverLetterId, patch },
  { CoverLetterModel = CoverLetter } = {}
) {
  assertDatabaseConnected();

  const updateFields = {};
  if (patch.title !== undefined) updateFields.title = patch.title;
  if (patch.tone !== undefined) updateFields.tone = patch.tone;
  if (patch.letterContent !== undefined) updateFields.letterContent = patch.letterContent;

  const updated = await CoverLetterModel.findOneAndUpdate(
    { _id: coverLetterId, userId },
    { $set: updateFields },
    { returnDocument: 'after' }
  ).lean();

  if (!updated) {
    throw new AppError(404, 'Cover letter not found.', { code: 'COVER_LETTER_NOT_FOUND' });
  }

  return {
    coverLetter: toPublicCoverLetter(updated),
  };
}

export async function getCoverLetterPdfDownload(
  { userId, coverLetterId },
  { CoverLetterModel = CoverLetter, pdfGenerator = generateCoverLetterPdf } = {}
) {
  assertDatabaseConnected();

  const doc = await CoverLetterModel.findOne({ _id: coverLetterId, userId }).lean();
  if (!doc) {
    throw new AppError(404, 'Cover letter not found.', { code: 'COVER_LETTER_NOT_FOUND' });
  }

  const fileName = buildProfessionalDocumentFileName({
    fullName: doc.letterContent?.contact?.fullName || '',
    jobTitle: doc.jobContext?.jobTitle || '',
    kind: 'cover_letter',
  });

  return pdfGenerator({
    letterContent: doc.letterContent || {},
    title: doc.jobContext?.jobTitle ? `${doc.jobContext.jobTitle} Cover Letter` : 'Cover Letter',
    fileName,
  });
}

export async function deleteCoverLetterById(
  { userId, coverLetterId },
  { CoverLetterModel = CoverLetter } = {}
) {
  assertDatabaseConnected();

  const deleted = await CoverLetterModel.findOneAndDelete({
    _id: coverLetterId,
    userId,
  }).lean();
  if (!deleted) {
    throw new AppError(404, 'Cover letter not found.', { code: 'COVER_LETTER_NOT_FOUND' });
  }

  return {
    deleted: true,
    id: String(deleted._id),
  };
}
