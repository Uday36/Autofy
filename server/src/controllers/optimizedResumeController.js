import {
  deleteOptimizedResumeById,
  generateOptimizedResume,
  getOptimizedResumeById,
  getOptimizedResumePdfDownload,
  listOptimizedResumes,
  updateOptimizedResume,
} from '../services/optimizedResumeService.js';
import { AppError } from '../utils/appError.js';
import {
  objectIdSchema,
  parseHistoryLimit,
} from '../validators/optimizedResumeValidators.js';

function buildContentDisposition(fileName) {
  const asciiFallback = String(fileName || 'optimized_resume.pdf')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\;]/g, '_');
  const encoded = encodeURIComponent(fileName || 'optimized_resume.pdf');
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function handleGenerateOptimizedResume(req, res, next) {
  try {
    const result = await generateOptimizedResume({
      userId: req.auth.userId,
      jobAnalysisId: req.body.jobAnalysisId,
    });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleListOptimizedResumes(req, res, next) {
  try {
    let jobAnalysisId = null;
    if (req.query?.jobAnalysisId) {
      const parsed = objectIdSchema.safeParse(String(req.query.jobAnalysisId));
      if (!parsed.success) {
        return next(new AppError(400, 'Invalid job analysis identifier.', { code: 'VALIDATION_ERROR' }));
      }
      jobAnalysisId = parsed.data;
    }

    const result = await listOptimizedResumes({
      userId: req.auth.userId,
      jobAnalysisId,
      limit: parseHistoryLimit(req.query?.limit),
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetOptimizedResume(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid optimized resume identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await getOptimizedResumeById({
      userId: req.auth.userId,
      optimizedResumeId: parsedId.data,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleUpdateOptimizedResume(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid optimized resume identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await updateOptimizedResume({
      userId: req.auth.userId,
      optimizedResumeId: parsedId.data,
      patch: req.body,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleDownloadOptimizedResumePdf(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid optimized resume identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const { buffer, fileName, mimeType } = await getOptimizedResumePdfDownload({
      userId: req.auth.userId,
      optimizedResumeId: parsedId.data,
    });

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', buildContentDisposition(fileName));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');

    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
}

export async function handleDeleteOptimizedResume(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid optimized resume identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await deleteOptimizedResumeById({
      userId: req.auth.userId,
      optimizedResumeId: parsedId.data,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
