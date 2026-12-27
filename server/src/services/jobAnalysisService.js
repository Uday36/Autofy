import mongoose from 'mongoose';
import {
  JobAnalysis,
  toPublicJobAnalysis,
  toPublicJobAnalysisSummary,
} from '../models/JobAnalysis.js';
import { ProfessionalProfile, toPublicProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiJobAnalysis } from './aiProviderService.js';
import {
  detectPromptInjection,
  parseJobDescriptionHints,
  sanitizeSourceUrl,
} from './jobDescriptionParser.js';
import { groundAiAnalysis } from './jobMatchingService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

/**
 * Runs an AI job description analysis strictly grounded in the authenticated user's
 * MongoDB profile and original resume. NEVER modifies the resume or profile.
 */
export async function analyzeJobDescription(
  {
    userId,
    jobDescription,
    jobTitle = '',
    companyName = '',
    location = '',
    employmentType = '',
    sourceUrl,
  },
  {
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    AnalysisModel = JobAnalysis,
    aiAnalyzer = runGeminiJobAnalysis,
  } = {}
) {
  assertDatabaseConnected();

  const injection = detectPromptInjection(jobDescription);
  const { sanitizedText, jobInfo: hintJobInfo } = parseJobDescriptionHints(jobDescription, {
    jobTitle,
    companyName,
    location,
    employmentType,
  });
  const { sourceUrl: cleanSourceUrl, sourceDomain } = sanitizeSourceUrl(sourceUrl);

  const [profileDoc, resumeDoc] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
  ]);

  const profileData = profileDoc ? toPublicProfile(profileDoc) : null;
  const resumeParsedData = resumeDoc?.parsedData || null;

  const aiResult = await aiAnalyzer({
    sanitizedJd: sanitizedText,
    profileData: profileData
      ? {
          summary: profileData.summary,
          skills: profileData.skills,
          education: profileData.education,
          experience: profileData.experience,
          internships: profileData.internships,
          projects: profileData.projects,
          certifications: profileData.certifications,
          achievements: profileData.achievements,
          languages: profileData.languages,
        }
      : null,
    resumeData: resumeParsedData,
    hintOverrides: {
      jobTitle: hintJobInfo.jobTitle,
      companyName: hintJobInfo.companyName,
      location: hintJobInfo.location,
      employmentType: hintJobInfo.employmentType,
    },
  });

  const grounded = groundAiAnalysis({
    aiAnalysis: aiResult.analysis,
    hintJobInfo,
    profile: profileData,
    resumeParsedData,
  });

  const record = await AnalysisModel.create({
    userId,
    sourceUrl: cleanSourceUrl,
    sourceDomain,
    jobInfo: grounded.jobInfo,
    rawDescriptionExcerpt: sanitizedText.slice(0, 600),
    descriptionLength: sanitizedText.length,
    profileSnapshotMeta: {
      hasProfile: Boolean(profileDoc),
      hasResume: Boolean(resumeDoc),
      resumeFileName: resumeDoc?.originalFileName || null,
      profileUpdatedAt: profileDoc?.updatedAt || null,
    },
    matching: grounded.matching,
    securityFlags: injection.flags,
    aiProvider: {
      provider: aiResult.provider || 'gemini',
      model: aiResult.model || '',
    },
  });

  return {
    analysis: toPublicJobAnalysis(record),
  };
}

export async function listJobAnalyses(
  { userId, limit = 20 },
  { AnalysisModel = JobAnalysis } = {}
) {
  assertDatabaseConnected();

  const docs = await AnalysisModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return {
    items: (docs || []).map(toPublicJobAnalysisSummary),
  };
}

export async function getJobAnalysisById(
  { userId, analysisId },
  { AnalysisModel = JobAnalysis } = {}
) {
  assertDatabaseConnected();

  const doc = await AnalysisModel.findOne({ _id: analysisId, userId }).lean();
  if (!doc) {
    throw new AppError(404, 'Job analysis not found.', { code: 'ANALYSIS_NOT_FOUND' });
  }

  return {
    analysis: toPublicJobAnalysis(doc),
  };
}

export async function deleteJobAnalysisById(
  { userId, analysisId },
  { AnalysisModel = JobAnalysis } = {}
) {
  assertDatabaseConnected();

  const deleted = await AnalysisModel.findOneAndDelete({ _id: analysisId, userId }).lean();
  if (!deleted) {
    throw new AppError(404, 'Job analysis not found.', { code: 'ANALYSIS_NOT_FOUND' });
  }

  return {
    deleted: true,
    id: String(deleted._id),
  };
}
