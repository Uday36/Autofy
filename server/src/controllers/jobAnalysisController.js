import {
  analyzeJobDescription,
  deleteJobAnalysisById,
  getJobAnalysisById,
  listJobAnalyses,
} from '../services/jobAnalysisService.js';
import { AppError } from '../utils/appError.js';
import {
  objectIdSchema,
  parseHistoryLimit,
} from '../validators/jobAnalysisValidators.js';

export async function handleAnalyzeJob(req, res, next) {
  try {
    const result = await analyzeJobDescription({
      userId: req.auth.userId,
      ...req.body,
    });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleListJobAnalyses(req, res, next) {
  try {
    const limit = parseHistoryLimit(req.query?.limit);
    const result = await listJobAnalyses({
      userId: req.auth.userId,
      limit,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetJobAnalysis(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid analysis identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await getJobAnalysisById({
      userId: req.auth.userId,
      analysisId: parsedId.data,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleDeleteJobAnalysis(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid analysis identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await deleteJobAnalysisById({
      userId: req.auth.userId,
      analysisId: parsedId.data,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
