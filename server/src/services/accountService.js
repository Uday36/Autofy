import mongoose from 'mongoose';
import { AnswerMemory, toPublicAnswerMemory } from '../models/AnswerMemory.js';
import { AutomationTask, toPublicAutomationTask } from '../models/AutomationTask.js';
import { CoverLetter, toPublicCoverLetter } from '../models/CoverLetter.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { EmailSendRecord } from '../models/EmailSendRecord.js';
import { JobAnalysis, toPublicJobAnalysis } from '../models/JobAnalysis.js';
import { OptimizedResume, toPublicOptimizedResume } from '../models/OptimizedResume.js';
import { PersonalAnswer, toPublicPersonalAnswer } from '../models/PersonalAnswer.js';
import { PersonalQuestion, toPublicPersonalQuestion } from '../models/PersonalQuestion.js';
import { ProfessionalProfile, toPublicProfile } from '../models/ProfessionalProfile.js';
import { QuestionAnswerLink, toPublicQuestionAnswerLink } from '../models/QuestionAnswerLink.js';
import { Resume, toPublicResume } from '../models/Resume.js';
import { Session } from '../models/Session.js';
import { User, toPublicUser } from '../models/User.js';
import { AppError } from '../utils/appError.js';
import { deleteResumeFile } from './storageService.js';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

/**
 * Exports all user-owned application data as a clean, secret-free JSON snapshot.
 * Excludes internal storage keys, file hashes, token hashes, and raw OTP records.
 */
export async function exportUserData(
  { userId },
  {
    UserModel = User,
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    AnalysisModel = JobAnalysis,
    OptimizedModel = OptimizedResume,
    CoverLetterModel = CoverLetter,
    AnswerMemoryModel = AnswerMemory,
    PersonalQuestionModel = PersonalQuestion,
    PersonalAnswerModel = PersonalAnswer,
    QuestionAnswerLinkModel = QuestionAnswerLink,
    AutomationTaskModel = AutomationTask,
  } = {}
) {
  assertDatabaseConnected();

  const [
    userDoc,
    profileDoc,
    resumeDoc,
    analyses,
    optimizedResumes,
    coverLetters,
    answerMemories,
    personalQuestions,
    personalAnswers,
    questionAnswerLinks,
    automationTasks,
  ] = await Promise.all([
    UserModel.findById(userId).lean(),
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
    AnalysisModel.find({ userId }).sort({ createdAt: -1 }).lean(),
    OptimizedModel.find({ userId }).sort({ createdAt: -1 }).lean(),
    CoverLetterModel.find({ userId }).sort({ createdAt: -1 }).lean(),
    AnswerMemoryModel.find({ userId }).sort({ updatedAt: -1 }).lean(),
    PersonalQuestionModel.find({ userId }).sort({ updatedAt: -1 }).lean(),
    PersonalAnswerModel.find({ userId }).sort({ updatedAt: -1 }).lean(),
    QuestionAnswerLinkModel.find({ userId }).lean(),
    AutomationTaskModel.find({ userId }).sort({ lastActivityAt: -1 }).lean(),
  ]);

  if (!userDoc) {
    throw new AppError(404, 'Account not found.', { code: 'USER_NOT_FOUND' });
  }

  return {
    exportVersion: '1.0',
    exportedAt: new Date().toISOString(),
    product: 'Autofy',
    account: toPublicUser(userDoc),
    profile: profileDoc ? toPublicProfile(profileDoc) : null,
    resume: resumeDoc ? toPublicResume(resumeDoc) : null,
    jobAnalyses: (analyses || []).map(toPublicJobAnalysis),
    optimizedResumes: (optimizedResumes || []).map(toPublicOptimizedResume),
    coverLetters: (coverLetters || []).map(toPublicCoverLetter),
    answerMemories: (answerMemories || []).map(toPublicAnswerMemory),
    personalAnswerLibrary: {
      questions: (personalQuestions || []).map((q) => toPublicPersonalQuestion(q)),
      answers: (personalAnswers || []).map((a) => toPublicPersonalAnswer(a)),
      links: (questionAnswerLinks || []).map((l) => toPublicQuestionAnswerLink(l)),
    },
    automationTasks: (automationTasks || []).map((t) => toPublicAutomationTask(t)),
  };
}

/**
 * Permanently deletes the authenticated user's account, private stored resume file,
 * sessions, OTP records, profile, analyses, optimized resumes, and cover letters.
 * Never affects any other user's data.
 */
export async function deleteUserAccount(
  { userId },
  {
    UserModel = User,
    SessionModel = Session,
    OtpModel = EmailOtp,
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    AnalysisModel = JobAnalysis,
    OptimizedModel = OptimizedResume,
    CoverLetterModel = CoverLetter,
    AnswerMemoryModel = AnswerMemory,
    PersonalQuestionModel = PersonalQuestion,
    PersonalAnswerModel = PersonalAnswer,
    QuestionAnswerLinkModel = QuestionAnswerLink,
    AutomationTaskModel = AutomationTask,
    EmailSendRecordModel = EmailSendRecord,
    deleteFile = deleteResumeFile,
  } = {}
) {
  assertDatabaseConnected();

  const userDoc = await UserModel.findById(userId).lean();
  if (!userDoc) {
    throw new AppError(404, 'Account not found.', { code: 'USER_NOT_FOUND' });
  }

  // Read private stored file key before removing DB records, then delete DB records FIRST
  // so a transient DB failure never orphans a record pointing to an already-deleted file.
  const resumeDoc = await ResumeModel.findOne({ userId }).select('+storedFileKey').lean();
  const storedFileKey = resumeDoc?.storedFileKey || null;

  await Promise.all([
    AutomationTaskModel.deleteMany({ userId }),
    EmailSendRecordModel.deleteMany({ userId }),
    QuestionAnswerLinkModel.deleteMany({ userId }),
    PersonalQuestionModel.deleteMany({ userId }),
    PersonalAnswerModel.deleteMany({ userId }),
    AnswerMemoryModel.deleteMany({ userId }),
    CoverLetterModel.deleteMany({ userId }),
    OptimizedModel.deleteMany({ userId }),
    AnalysisModel.deleteMany({ userId }),
    ProfileModel.deleteMany({ userId }),
    ResumeModel.deleteMany({ userId }),
    SessionModel.deleteMany({ userId }),
    userDoc.email ? OtpModel.deleteMany({ email: userDoc.email }) : Promise.resolve(),
  ]);

  await UserModel.deleteOne({ _id: userId });

  if (storedFileKey) {
    try {
      await deleteFile(storedFileKey);
    } catch {
      console.warn('[account] Failed to remove stored resume file after account deletion.');
    }
  }

  return {
    deleted: true,
    userId: String(userId),
  };
}
