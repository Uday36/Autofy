import {
  deleteCurrentResume,
  getCurrentParsedResume,
  getCurrentResume,
  getCurrentResumeDownload,
  uploadOrReplaceResume,
} from '../services/resumeService.js';

function buildContentDisposition(fileName) {
  const asciiFallback = String(fileName || 'resume')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\;]/g, '_');
  const encoded = encodeURIComponent(fileName || 'resume');
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function handleUploadResume(req, res, next) {
  try {
    const result = await uploadOrReplaceResume({
      userId: req.auth.userId,
      file: req.file,
    });
    return res.status(result.replaced ? 200 : 201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetCurrentResume(req, res, next) {
  try {
    const result = await getCurrentResume({ userId: req.auth.userId });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetParsedResume(req, res, next) {
  try {
    const result = await getCurrentParsedResume({ userId: req.auth.userId });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleDownloadResume(req, res, next) {
  try {
    const { stream, originalFileName, mimeType, fileSizeBytes } =
      await getCurrentResumeDownload({ userId: req.auth.userId });

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', String(fileSizeBytes));
    res.setHeader('Content-Disposition', buildContentDisposition(originalFileName));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');

    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Unable to read resume file.' });
      } else {
        res.destroy();
      }
    });

    return stream.pipe(res);
  } catch (error) {
    return next(error);
  }
}

export async function handleDeleteResume(req, res, next) {
  try {
    const result = await deleteCurrentResume({ userId: req.auth.userId });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
