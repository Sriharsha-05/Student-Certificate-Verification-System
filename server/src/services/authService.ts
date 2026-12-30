import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { IUser, User, UserRole } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { Certificate } from '../models/Certificate';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  studentId?: string;
}

export interface SanitizedUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentId?: string;
  institution?: string;
  department?: string;
  walletAddress?: string;
  createdAt: Date;
}

export function sanitizeUser(user: IUser): SanitizedUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
    institution: user.institution,
    department: user.department,
    walletAddress: user.walletAddress,
    createdAt: user.createdAt,
  };
}

export function signAuthToken(user: IUser): string {
  const payload: JwtPayload = {
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
    studentId: user.studentId,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  password: string;
  role: 'STUDENT' | 'VERIFIER';
  studentId?: string;
  institution?: string;
  department?: string;
  walletAddress?: string;
}): Promise<{ user: SanitizedUser; token: string }> {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists', 'EMAIL_EXISTS');
  }

  if (input.role === 'STUDENT' && input.studentId) {
    const existingStudentId = await User.findOne({ studentId: input.studentId });
    if (existingStudentId) {
      throw new ApiError(
        409,
        'This Student ID is already registered to another user',
        'STUDENT_ID_EXISTS',
      );
    }
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);

  const user = await User.create({
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    passwordHash,
    role: input.role,
    studentId: input.studentId,
    institution: input.institution,
    department: input.department,
    walletAddress: input.walletAddress?.toLowerCase(),
  });

  // Automatically link any pre-issued certificates matching this student's email or studentId
  if (user.role === 'STUDENT') {
    const linkConditions: Record<string, unknown>[] = [{ studentEmail: user.email }];
    if (user.studentId) {
      linkConditions.push({ studentId: user.studentId });
    }
    await Certificate.updateMany(
      { $or: linkConditions, studentUser: { $exists: false } },
      { $set: { studentUser: user._id } },
    );
  }

  const token = signAuthToken(user);
  return { user: sanitizeUser(user), token };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ user: SanitizedUser; token: string }> {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user);
  return { user: sanitizeUser(user), token };
}
