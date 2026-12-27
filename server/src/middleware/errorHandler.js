import { env } from '../config/env.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  let publicMessage = 'An unexpected server error occurred.';
  let code;
  let retryAfterSeconds;

  if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    publicMessage = 'Invalid JSON request body.';
  } else if (err?.type === 'entity.too.large') {
    statusCode = 413;
    publicMessage = 'Request payload exceeds the allowed size limit.';
  } else if (err?.isCorsError) {
    statusCode = 403;
    publicMessage = 'Origin is not allowed by CORS policy.';
  } else if (statusCode >= 400 && statusCode < 600 && err?.name === 'AppError') {
    publicMessage = err.message;
    code = err.code;
    retryAfterSeconds = err.retryAfterSeconds;
  } else if (statusCode >= 400 && statusCode < 500 && typeof err?.message === 'string') {
    publicMessage = err.message;
  }

  if (retryAfterSeconds) {
    res.set('Retry-After', String(retryAfterSeconds));
  }

  const requestId = req?.requestId || null;
  const safePath = String(req?.path || req?.originalUrl || '').split('?')[0].slice(0, 160);

  if (!env.isProduction) {
    const method = req?.method || 'UNKNOWN';
    console.error(
      `[error] ${statusCode} ${method} ${safePath}${requestId ? ` [req:${requestId}]` : ''} - ${err?.name || 'Error'}${code ? ` (${code})` : ''}: ${err?.message || 'No message'}`
    );
    if (statusCode >= 500 && err?.stack) {
      console.error(err.stack);
    }
  } else if (statusCode >= 500) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'http_server_error',
        requestId,
        statusCode,
        method: req?.method || 'UNKNOWN',
        path: safePath,
        code: code || 'INTERNAL_SERVER_ERROR',
        errorName: err?.name || 'Error',
        timestamp: new Date().toISOString(),
      })
    );
  }

  const body = { error: publicMessage };
  if (code) {
    body.code = code;
  }
  if (retryAfterSeconds) {
    body.retryAfterSeconds = retryAfterSeconds;
  }
  if (requestId) {
    body.requestId = requestId;
  }

  return res.status(statusCode).json(body);
}
