import { sendError } from '../utils/response.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'APP_ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(_req, res) {
  return sendError(res, 'Route not found', 404, 'NOT_FOUND');
}

export function errorHandler(err, _req, res, _next) {
  const isProd = process.env.NODE_ENV === 'production';

  if (err instanceof AppError) {
    const safeMsg = isProd && err.statusCode >= 500 ? 'An unexpected error occurred' : err.message;
    const safeDetails = isProd && err.statusCode >= 500 ? undefined : err.details;
    return sendError(res, safeMsg, err.statusCode, err.code, safeDetails);
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 'Invalid JSON request payload', 400, 'INVALID_JSON');
  }

  if (err?.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE'
      ? 'Uploaded file exceeds the maximum allowed size'
      : 'Invalid file upload request';
    return sendError(res, msg, 400, 'UPLOAD_ERROR');
  }

  if (err?.name === 'ZodError') {
    const issues = Array.isArray(err.issues || err.errors)
      ? (err.issues || err.errors).map((issue) => ({
          field: Array.isArray(issue.path) ? issue.path.join('.') : '',
          message: issue.message || 'Invalid value',
        }))
      : undefined;
    return sendError(res, 'Validation failed', 400, 'VALIDATION_ERROR', issues);
  }

  if (err?.code === 'P2002') {
    return sendError(res, 'Duplicate record conflict', 409, 'DUPLICATE_RECORD');
  }

  console.error('[ERROR]', err?.code || err?.name || 'Error', err?.message || '');
  return sendError(
    res,
    isProd ? 'An unexpected error occurred' : err?.message || 'Internal error',
    500,
    'INTERNAL_ERROR'
  );
}
