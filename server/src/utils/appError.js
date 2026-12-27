export class AppError extends Error {
  constructor(statusCode, message, options = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = options.code || undefined;
    this.details = options.details || undefined;
    this.retryAfterSeconds = options.retryAfterSeconds || undefined;
  }
}
