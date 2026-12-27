import { AppError } from '../utils/appError.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const firstIssue = result.error.issues[0];
      const message = firstIssue?.message || 'Invalid request payload.';
      return next(new AppError(400, message, { code: 'VALIDATION_ERROR' }));
    }

    req.body = result.data;
    return next();
  };
}
