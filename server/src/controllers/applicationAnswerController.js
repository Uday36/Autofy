import {
  createAnswerMemory,
  deleteAnswerMemory,
  generateApplicationAnswers,
  listAnswerMemories,
  updateAnswerMemory,
} from '../services/applicationAnswerService.js';
import { AppError } from '../utils/appError.js';
import {
  objectIdSchema,
  parseMemoryLimit,
} from '../validators/applicationAnswerValidators.js';

function assertValidId(rawId) {
  const parsed = objectIdSchema.safeParse(rawId);
  if (!parsed.success) {
    throw new AppError(400, 'Invalid saved answer identifier.', {
      code: 'VALIDATION_ERROR',
    });
  }
  return parsed.data;
}

export async function handleGenerateApplicationAnswers(req, res, next) {
  try {
    const result = await generateApplicationAnswers({
      userId: req.auth.userId,
      questions: req.body.questions,
      jobContext: req.body.jobContext,
      jobAnalysisId: req.body.jobAnalysisId,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleListAnswerMemories(req, res, next) {
  try {
    const limit = parseMemoryLimit(req.query.limit);
    const items = await listAnswerMemories({ userId: req.auth.userId, limit });
    res.status(200).json({ items });
  } catch (error) {
    next(error);
  }
}

export async function handleCreateAnswerMemory(req, res, next) {
  try {
    const item = await createAnswerMemory({
      userId: req.auth.userId,
      ...req.body,
    });
    res.status(201).json({ item });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateAnswerMemory(req, res, next) {
  try {
    const id = assertValidId(req.params.id);
    const item = await updateAnswerMemory({
      userId: req.auth.userId,
      id,
      patch: req.body,
    });
    res.status(200).json({ item });
  } catch (error) {
    next(error);
  }
}

export async function handleDeleteAnswerMemory(req, res, next) {
  try {
    const id = assertValidId(req.params.id);
    const result = await deleteAnswerMemory({
      userId: req.auth.userId,
      id,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
