import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB maximum limit'
        : `File upload error: ${err.message}`;
    res.status(400).json({
      success: false,
      message,
      code: 'FILE_UPLOAD_ERROR',
    });
    return;
  }

  // Mongoose duplicate key error
  if (
    err &&
    typeof err === 'object' &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: 'A duplicate record with this unique identifier already exists',
      code: 'DUPLICATE_RECORD',
    });
    return;
  }

  const errorMessage =
    env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Internal server error';

  if (env.NODE_ENV !== 'test') {
    console.error('[ERROR]', err);
  }

  res.status(500).json({
    success: false,
    message: errorMessage,
    code: 'INTERNAL_SERVER_ERROR',
  });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: 'Requested API route does not exist',
    code: 'ROUTE_NOT_FOUND',
  });
}
