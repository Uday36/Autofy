import mongoose from 'mongoose';
import { JobAnalysis } from '../models/JobAnalysis.js';
import {
  OptimizedResume,
  toPublicOptimizedResume,
  toPublicOptimizedResumeSummary,
} from '../models/OptimizedResume.js';
import { ProfessionalProfile, toPublicProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiResumeOptimization } from './aiProviderService.js';
import {
  buildProfessionalDocumentFileName,
  generateOptimizedResumePdf,
} from './pdfGeneratorService.js';
import {
  buildBaselineResumeData,
  guardOptimizedResume,
} from './resumeOptimizationGuardService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function buildResumeTitle(jobInfo = {}) {
  const parts = [jobInfo.jobTitle, jobInfo.companyName].filter(Boolean);
  if (parts.length === 0) return 'Optimized Resume';
  return parts.join(' - ').slice(0, 180);
}

/**
 * Generates a separate, job-specific optimized resume linked to an owned Phase 9 JobAnalysis.
 * NEVER modifies the original Resume or ProfessionalProfile documents.
 */
export async function generateOptimizedResume(
  { userId, jobAnalysisId },
  {
    AnalysisModel = JobAnalysis,
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    OptimizedModel = OptimizedResume,
    aiOptimizer = runGeminiResumeOptimization,
  } = {}
) {
  assertDatabaseConnected();

  const [analysisDoc, profileDoc, resumeDoc] = await Promise.all([
    AnalysisModel.findOne({ _id: jobAnalysisId, userId }).lean(),
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
  ]);

  if (!analysisDoc) {
    throw new AppError(404, 'Selected job analysis was not found.', {
      code: 'ANALYSIS_NOT_FOUND',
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
      baseline.education.length > 0
  );

  if (!hasAnyData) {
    throw new AppError(
      400,
      'Add information to your Professional Profile or upload a resume before optimizing.',
      { code: 'INSUFFICIENT_PROFILE_DATA' }
    );
  }

  const aiResult = await aiOptimizer({
    baseline,
    jobAnalysis: analysisDoc,
  });

  const guarded = guardOptimizedResume({
    aiOutput: aiResult.optimization,
    baseline,
    profile: profileData,
    resumeParsedData,
    jobAnalysis: analysisDoc,
  });

  const jobInfo = analysisDoc.jobInfo || {};
  const record = await OptimizedModel.create({
    userId,
    jobAnalysisId: analysisDoc._id,
    title: buildResumeTitle(jobInfo),
    jobContext: {
      jobTitle: jobInfo.jobTitle || '',
      companyName: jobInfo.companyName || '',
      location: jobInfo.location || '',
    },
    sourceMeta: {
      hasProfile: Boolean(profileDoc),
      hasResume: Boolean(resumeDoc),
      originalResumeFileName: resumeDoc?.originalFileName || null,
      profileUpdatedAt: profileDoc?.updatedAt || null,
    },
    resumeContent: guarded.resumeContent,
    changes: guarded.changes,
    missingInformation: guarded.missingInformation,
    warnings: guarded.warnings,
    securityFlags: Array.isArray(analysisDoc.securityFlags) ? [...analysisDoc.securityFlags] : [],
    aiProvider: {
      provider: aiResult.provider || 'gemini',
      model: aiResult.model || '',
    },
  });

  return {
    optimizedResume: toPublicOptimizedResume(record),
  };
}

export async function listOptimizedResumes(
  { userId, jobAnalysisId = null, limit = 20 },
  { OptimizedModel = OptimizedResume } = {}
) {
  assertDatabaseConnected();

  const filter = { userId };
  if (jobAnalysisId) {
    filter.jobAnalysisId = jobAnalysisId;
  }

  const docs = await OptimizedModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return {
    items: (docs || []).map(toPublicOptimizedResumeSummary),
  };
}

export async function getOptimizedResumeById(
  { userId, optimizedResumeId },
  { OptimizedModel = OptimizedResume } = {}
) {
  assertDatabaseConnected();

  const doc = await OptimizedModel.findOne({ _id: optimizedResumeId, userId }).lean();
  if (!doc) {
    throw new AppError(404, 'Optimized resume not found.', {
      code: 'OPTIMIZED_RESUME_NOT_FOUND',
    });
  }

  return {
    optimizedResume: toPublicOptimizedResume(doc),
  };
}

export async function updateOptimizedResume(
  { userId, optimizedResumeId, patch },
  { OptimizedModel = OptimizedResume } = {}
) {
  assertDatabaseConnected();

  const updateFields = {};
  if (patch.title !== undefined) {
    updateFields.title = patch.title;
  }
  if (patch.resumeContent !== undefined) {
    updateFields.resumeContent = patch.resumeContent;
  }

  const updated = await OptimizedModel.findOneAndUpdate(
    { _id: optimizedResumeId, userId },
    { $set: updateFields },
    { returnDocument: 'after' }
  ).lean();

  if (!updated) {
    throw new AppError(404, 'Optimized resume not found.', {
      code: 'OPTIMIZED_RESUME_NOT_FOUND',
    });
  }

  return {
    optimizedResume: toPublicOptimizedResume(updated),
  };
}

export async function getOptimizedResumePdfDownload(
  { userId, optimizedResumeId },
  { OptimizedModel = OptimizedResume, pdfGenerator = generateOptimizedResumePdf } = {}
) {
  assertDatabaseConnected();

  const doc = await OptimizedModel.findOne({ _id: optimizedResumeId, userId }).lean();
  if (!doc) {
    throw new AppError(404, 'Optimized resume not found.', {
      code: 'OPTIMIZED_RESUME_NOT_FOUND',
    });
  }

  const fileName = buildProfessionalDocumentFileName({
    fullName: doc.resumeContent?.contact?.fullName || '',
    jobTitle: doc.jobContext?.jobTitle || '',
    kind: 'resume',
  });

  return pdfGenerator({
    resumeContent: doc.resumeContent || {},
    title: doc.jobContext?.jobTitle || 'Resume',
    fileName,
  });
}

export async function deleteOptimizedResumeById(
  { userId, optimizedResumeId },
  { OptimizedModel = OptimizedResume } = {}
) {
  assertDatabaseConnected();

  const deleted = await OptimizedModel.findOneAndDelete({
    _id: optimizedResumeId,
    userId,
  }).lean();
  if (!deleted) {
    throw new AppError(404, 'Optimized resume not found.', {
      code: 'OPTIMIZED_RESUME_NOT_FOUND',
    });
  }

  return {
    deleted: true,
    id: String(deleted._id),
  };
}
