import { Router } from 'express';
import {
  handleCreateAnswerMemory,
  handleDeleteAnswerMemory,
  handleGenerateApplicationAnswers,
  handleListAnswerMemories,
  handleUpdateAnswerMemory,
} from '../controllers/applicationAnswerController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  createAnswerMemorySchema,
  generateApplicationAnswersSchema,
  updateAnswerMemorySchema,
} from '../validators/applicationAnswerValidators.js';

export const applicationAnswersRouter = Router();
applicationAnswersRouter.use(requireAuth);
applicationAnswersRouter.post(
  '/generate',
  applicationAnswerLimiter,
  validateBody(generateApplicationAnswersSchema),
  handleGenerateApplicationAnswers
);

export const answerMemoryRouter = Router();
answerMemoryRouter.use(requireAuth);
answerMemoryRouter.get('/', handleListAnswerMemories);
answerMemoryRouter.post('/', validateBody(createAnswerMemorySchema), handleCreateAnswerMemory);
answerMemoryRouter.put('/:id', validateBody(updateAnswerMemorySchema), handleUpdateAnswerMemory);
answerMemoryRouter.delete('/:id', handleDeleteAnswerMemory);
