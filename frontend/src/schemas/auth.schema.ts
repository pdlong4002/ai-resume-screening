import { z } from 'zod';
import { VALIDATION_MESSAGES } from '../constants';

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, { message: VALIDATION_MESSAGES.EMAIL_REQUIRED })
    .email({ message: VALIDATION_MESSAGES.EMAIL_INVALID }),
  password: z
    .string()
    .min(6, { message: VALIDATION_MESSAGES.PASSWORD_MIN }),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(1, { message: VALIDATION_MESSAGES.FULL_NAME_REQUIRED }),
    email: z
      .string()
      .min(1, { message: VALIDATION_MESSAGES.EMAIL_REQUIRED })
      .email({ message: VALIDATION_MESSAGES.EMAIL_INVALID }),
    password: z
      .string()
      .min(6, { message: VALIDATION_MESSAGES.PASSWORD_MIN }),
    confirmPassword: z
      .string()
      .min(1, { message: 'Please confirm your password' }),
    role: z.enum(['CANDIDATE', 'RECRUITER'], {
      errorMap: () => ({ message: VALIDATION_MESSAGES.ROLE_REQUIRED }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
