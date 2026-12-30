import { z } from 'zod';

const txHashRegex = /^0x[0-9a-fA-F]{64}$/;

export const prepareCertificateSchema = z.object({
  studentFullName: z.string().min(2).max(120),
  studentId: z.string().min(2).max(64),
  studentEmail: z.string().email().optional().or(z.literal('')),
  universityName: z.string().min(2).max(180),
  degreeCourse: z.string().min(2).max(180),
  department: z.string().min(2).max(120),
  graduationYear: z.coerce.number().int().min(1950).max(2100),
  certificateTitle: z.string().min(2).max(180),
  issueDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid issue date'),
  certificateId: z
    .string()
    .regex(
      /^[A-Za-z0-9_-]{6,64}$/,
      'Certificate ID must be 6-64 alphanumeric characters, dashes, or underscores',
    )
    .optional(),
  allowPublicNameDisplay: z.boolean().optional().default(true),
});

export const finalizeCertificateSchema = z.object({
  certificateId: z.string().min(6).max(64),
  transactionHash: z.string().regex(txHashRegex, 'Invalid Ethereum transaction hash'),
});

export const relayedIssueCertificateSchema = prepareCertificateSchema;

export const revokeCertificateSchema = z.object({
  reason: z.string().min(5, 'Revocation reason must be at least 5 characters').max(500),
  transactionHash: z.string().regex(txHashRegex, 'Invalid Ethereum transaction hash').optional(),
});

export const visibilityToggleSchema = z.object({
  allowPublicNameDisplay: z.boolean(),
});

export const verifyIdQuerySchema = z.object({
  method: z.enum(['ID', 'QR']).optional().default('ID'),
});
