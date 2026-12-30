import { Request, Response } from 'express';
import { loginUser, registerUser, sanitizeUser } from '../services/authService';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerUser(req.body);
  sendSuccess(res, 201, 'Account registered successfully', result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body);
  sendSuccess(res, 200, 'Authenticated successfully', result);
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }
  sendSuccess(res, 200, 'User profile retrieved', { user: sanitizeUser(req.user) });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const updates: Record<string, unknown> = {};
  if (req.body.fullName !== undefined) updates.fullName = req.body.fullName;
  if (req.body.institution !== undefined) updates.institution = req.body.institution;
  if (req.body.department !== undefined) updates.department = req.body.department;
  if (req.body.walletAddress !== undefined) {
    updates.walletAddress = req.body.walletAddress
      ? req.body.walletAddress.toLowerCase()
      : undefined;
  }

  const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
  if (!updated) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  sendSuccess(res, 200, 'Profile updated successfully', { user: sanitizeUser(updated) });
});
