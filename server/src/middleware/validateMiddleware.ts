import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/ApiError';
import { sanitizeValue } from '../utils/sanitize';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const sanitized = sanitizeValue(req.body);
    const parsed = schema.safeParse(sanitized);
    if (!parsed.success) {
      return next(
        new ApiError(
          400,
          parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
          'VALIDATION_ERROR',
          parsed.error.flatten().fieldErrors,
        ),
      );
    }
    req.body = parsed.data;
    next();
  };
}
