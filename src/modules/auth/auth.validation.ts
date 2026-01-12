import { z } from 'zod';
import { emailSchema } from '../../validations/common.validation';

// Password regex: at least one uppercase, one lowercase, one number, and one special character
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;

// Authentication Validation Schemas
export const registerSchema = z.object({
  name: z.string()
    .trim()
    .min(2, 'Name must be at least 2 characters long')
    .max(100, 'Name cannot exceed 100 characters'),
  
  email: emailSchema,
  
  phone: z.string()
    .trim()
    .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Phone must be a valid phone number')
    .optional(),
  
  password: z.string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password cannot exceed 128 characters')
    .regex(
      passwordRegex,
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  
  confirmPassword: z.string()
    .optional()
}).refine(
  (data) => !data.confirmPassword || data.password === data.confirmPassword,
  {
    message: 'Confirm password must match password',
    path: ['confirmPassword']
  }
);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string()
    .min(1, 'Password is required')
});

export const forgotPasswordSchema = z.object({
  email: emailSchema
});

export const resetPasswordSchema = z.object({
  token: z.string()
    .optional(),
  
  password: z.string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password cannot exceed 128 characters')
    .regex(
      passwordRegex,
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  
  confirmPassword: z.string()
    .optional()
}).refine(
  (data) => !data.confirmPassword || data.password === data.confirmPassword,
  {
    message: 'Confirm password must match password',
    path: ['confirmPassword']
  }
);

export const refreshTokenSchema = z.object({
  refreshToken: z.string()
    .min(1, 'Refresh token is required')
});

export const verifyEmailSchema = z.object({
  token: z.string()
    .min(1, 'Verification token is required')
});

export const resendVerificationSchema = z.object({
  email: emailSchema
});
