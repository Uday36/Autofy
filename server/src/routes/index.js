import { Router } from 'express';
import accountRoutes from './accountRoutes.js';
import agentRoutes from './agentRoutes.js';
import {
  answerMemoryRouter,
  applicationAnswersRouter,
} from './applicationAnswerRoutes.js';
import applicationEmailRoutes from './applicationEmailRoutes.js';
import authRoutes from './authRoutes.js';
import coverLetterRoutes from './coverLetterRoutes.js';
import healthRoutes from './healthRoutes.js';
import jobAnalysisRoutes from './jobAnalysisRoutes.js';
import jobDiscoveryRoutes from './jobDiscoveryRoutes.js';
import optimizedResumeRoutes from './optimizedResumeRoutes.js';
import personalLibraryRoutes from './personalLibraryRoutes.js';
import profileRoutes from './profileRoutes.js';
import resumeRoutes from './resumeRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/resumes', resumeRoutes);
router.use('/profile', profileRoutes);
router.use('/job-analysis', jobAnalysisRoutes);
router.use('/optimized-resumes', optimizedResumeRoutes);
router.use('/cover-letters', coverLetterRoutes);
router.use('/application-answers', applicationAnswersRouter);
router.use('/answer-memory', answerMemoryRouter);
router.use('/personal-library', personalLibraryRoutes);
router.use('/application-emails', applicationEmailRoutes);
router.use('/jobs', jobDiscoveryRoutes);
router.use('/agent', agentRoutes);
router.use('/account', accountRoutes);

export default router;
