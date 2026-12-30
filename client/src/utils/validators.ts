import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerFormSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    role: z.enum(['STUDENT', 'VERIFIER']),
    studentId: z.string().optional(),
    institution: z.string().optional(),
    department: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'STUDENT' && (!data.studentId || data.studentId.trim().length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Student ID is required for student accounts',
        path: ['studentId'],
      });
    }
  });

export const issueCertificateFormSchema = z.object({
  studentFullName: z.string().min(2, 'Student name is required').max(120),
  studentId: z.string().min(2, 'Student ID is required').max(64),
  studentEmail: z.string().email('Enter a valid student email').optional().or(z.literal('')),
  universityName: z.string().min(2, 'University name is required').max(180),
  degreeCourse: z.string().min(2, 'Degree / course is required').max(180),
  department: z.string().min(2, 'Department is required').max(120),
  graduationYear: z.coerce
    .number()
    .int()
    .min(1950, 'Enter a valid year')
    .max(2100, 'Enter a valid year'),
  certificateTitle: z.string().min(2, 'Certificate title is required').max(180),
  issueDate: z.string().min(4, 'Issue date is required'),
  certificateId: z
    .string()
    .regex(/^[A-Za-z0-9_-]{6,64}$/, '6-64 alphanumeric characters, dashes, or underscores')
    .optional()
    .or(z.literal('')),
  allowPublicNameDisplay: z.boolean().default(true),
});

export const revokeCertificateFormSchema = z.object({
  reason: z.string().min(5, 'Provide a clear audit reason (min 5 chars)').max(500),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type IssueCertificateFormValues = z.infer<typeof issueCertificateFormSchema>;
export type RevokeCertificateFormValues = z.infer<typeof revokeCertificateFormSchema>;
