import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.resumeMaxFileSizeBytes,
    files: 1,
    fields: 4,
  },
});

export function uploadResumeMiddleware(req, res, next) {
  upload.single('resume')(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            413,
            `Resume file exceeds the maximum allowed size of ${env.resumeMaxFileSizeMb} MB.`,
            { code: 'FILE_TOO_LARGE' }
          )
        );
      }
      if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new AppError(400, 'Upload a single resume file using the "resume" field.', {
            code: 'INVALID_UPLOAD_FIELD',
          })
        );
      }
      return next(
        new AppError(400, 'Invalid resume upload request.', { code: 'UPLOAD_ERROR' })
      );
    }

    return next(error);
  });
}
