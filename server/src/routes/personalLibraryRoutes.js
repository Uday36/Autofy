import { Router } from 'express';
import {
  handleCreateAnswer,
  handleCreateEntry,
  handleCreateQuestion,
  handleDeleteAnswer,
  handleDeleteEntry,
  handleDeleteQuestion,
  handleGetAnswerDetail,
  handleGetQuestionDetail,
  handleGetSnapshot,
  handleLinkAnswer,
  handleListAnswers,
  handleListEntries,
  handleListQuestions,
  handleRetrieveAnswers,
  handleSeedInitialLibrary,
  handleUnlinkAnswer,
  handleUpdateAnswer,
  handleUpdateEntry,
  handleUpdateLink,
  handleUpdateQuestion,
} from '../controllers/personalLibraryController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  createLibraryEntrySchema,
  createLinkSchema,
  createPersonalAnswerSchema,
  createPersonalQuestionSchema,
  retrieveAnswersSchema,
  updateLibraryEntrySchema,
  updateLinkSchema,
  updatePersonalAnswerSchema,
  updatePersonalQuestionSchema,
} from '../validators/personalLibraryValidators.js';

const router = Router();
router.use(requireAuth);

// Questions
router.get('/questions', handleListQuestions);
router.post('/questions', validateBody(createPersonalQuestionSchema), handleCreateQuestion);
router.get('/questions/:id', handleGetQuestionDetail);
router.put('/questions/:id', validateBody(updatePersonalQuestionSchema), handleUpdateQuestion);
router.delete('/questions/:id', handleDeleteQuestion);

// Answers
router.get('/answers', handleListAnswers);
router.post('/answers', validateBody(createPersonalAnswerSchema), handleCreateAnswer);
router.get('/answers/:id', handleGetAnswerDetail);
router.put('/answers/:id', validateBody(updatePersonalAnswerSchema), handleUpdateAnswer);
router.delete('/answers/:id', handleDeleteAnswer);

// Relationships
router.post('/links', validateBody(createLinkSchema), handleLinkAnswer);
router.put('/links/:linkId', validateBody(updateLinkSchema), handleUpdateLink);
router.delete('/links/:questionId/:answerId', handleUnlinkAnswer);

// Simple two-field entries (Question + Answer)
router.get('/entries', handleListEntries);
router.post('/entries', validateBody(createLibraryEntrySchema), handleCreateEntry);
router.put('/entries/:id', validateBody(updateLibraryEntrySchema), handleUpdateEntry);
router.delete('/entries/:id', handleDeleteEntry);

// AI retrieval, snapshot & owner-only initial dataset seed
router.post('/retrieve', applicationAnswerLimiter, validateBody(retrieveAnswersSchema), handleRetrieveAnswers);
router.get('/snapshot', handleGetSnapshot);
router.post('/seed-initial', applicationAnswerLimiter, handleSeedInitialLibrary);

export default router;
