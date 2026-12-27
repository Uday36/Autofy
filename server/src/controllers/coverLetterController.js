import {
  deleteCoverLetterById,
  generateCoverLetter,
  getCoverLetterById,
  getCoverLetterPdfDownload,
  listCoverLetters,
  regenerateCoverLetter,
  updateCoverLetter,
} from '../services/coverLetterService.js';
import { AppError } from '../utils/appError.js';
import {
  objectIdSchema,
  parseHistoryLimit,
} from '../validators/coverLetterValidators.js';

function buildContentDisposition(fileName) {
  const asciiFallback = String(fileName || 'cover_letter.pdf')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\;]/g, '_');
  const encoded = encodeURIComponent(fileName || 'cover_letter.pdf');
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function handleGenerateCoverLetter(req, res, next) {
  try {
    const result = await generateCoverLetter({
      userId: req.auth.userId,
      ...req.body,
    });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleRegenerateCoverLetter(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid cover letter identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await regenerateCoverLetter({
      userId: req.auth.userId,
      coverLetterId: parsedId.data,
      tone: req.body?.tone || null,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleListCoverLetters(req, res, next) {
  try {
    let jobAnalysisId = null;
    if (req.query?.jobAnalysisId) {
      const parsed = objectIdSchema.safeParse(String(req.query.jobAnalysisId));
      if (!parsed.success) {
        return next(new AppError(400, 'Invalid job analysis identifier.', { code: 'VALIDATION_ERROR' }));
      }
      jobAnalysisId = parsed.data;
    }

    const result = await listCoverLetters({
      userId: req.auth.userId,
      jobAnalysisId,
      limit: parseHistoryLimit(req.query?.limit),
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetCoverLetter(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid cover letter identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await getCoverLetterById({
      userId: req.auth.userId,
      coverLetterId: parsedId.data,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleUpdateCoverLetter(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid cover letter identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await updateCoverLetter({
      userId: req.auth.userId,
      coverLetterId: parsedId.data,
      patch: req.body,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleDownloadCoverLetterPdf(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid cover letter identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const { buffer, fileName, mimeType } = await getCoverLetterPdfDownload({
      userId: req.auth.userId,
      coverLetterId: parsedId.data,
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

export async function handleDeleteCoverLetter(req, res, next) {
  try {
    const parsedId = objectIdSchema.safeParse(req.params?.id);
    if (!parsedId.success) {
      return next(new AppError(400, 'Invalid cover letter identifier.', { code: 'VALIDATION_ERROR' }));
    }

    const result = await deleteCoverLetterById({
      userId: req.auth.userId,
      coverLetterId: parsedId.data,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
