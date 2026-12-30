import { z } from 'zod';

const ethAddressRegex = /^0x[0-9a-fA-F]{40}$/;

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    // Public registration strictly permits STUDENT or VERIFIER — never ADMIN
    role: z.enum(['STUDENT', 'VERIFIER']).default('STUDENT'),
    studentId: z.string().min(3).max(64).optional(),
    institution: z.string().min(2).max(160).optional(),
    department: z.string().min(2).max(120).optional(),
    walletAddress: z
      .string()
      .regex(ethAddressRegex, 'Invalid Ethereum wallet address')
      .optional()
      .or(z.literal('')),
  })
  .transform((val) => ({
    ...val,
    walletAddress: val.walletAddress || undefined,
  }));

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  institution: z.string().min(2).max(160).optional(),
  department: z.string().min(2).max(120).optional(),
  walletAddress: z
    .string()
    .regex(ethAddressRegex, 'Invalid Ethereum wallet address')
    .optional()
    .or(z.literal('')),
});
