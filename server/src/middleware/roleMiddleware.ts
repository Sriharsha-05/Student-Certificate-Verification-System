import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../models/User';
import { ApiError } from '../utils/ApiError';

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          'FORBIDDEN',
        ),
      );
    }
    next();
  };
}
