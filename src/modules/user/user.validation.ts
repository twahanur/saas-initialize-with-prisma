import { z } from 'zod';
import { paginationSchema, emailSchema } from '../../validations/common.validation';

import { PrismaClient } from "../../../node_modules/@prisma/client/tenant";

// Custom validation for unique email
export const emailExistsValidation = async (
  prisma: PrismaClient,
  email: string,
  excludeUserId?: number,
) => {
  try {
    // Email is unique globally
    const existingUser = await prisma.user.findFirst({
      where: { email },
      select: { id: true },
    });

    // If user exists and it's not the user being updated
    if (existingUser) {
      // If we're checking for a specific user (update scenario)
      if (excludeUserId !== undefined) {
        // User exists but it's a different user - email conflict
        if (existingUser.id !== Number(excludeUserId)) {
          return false;
        }
        // User exists and it's the same user - no conflict
        return true;
      } else {
        // Creating new user and email already exists - conflict
        return false;
      }
    }

    // No user with this email exists - OK
    return true;
  } catch (error) {
    return false;
  }
};

// Custom validation for unique phone
export const phoneExistsValidation = async (
  prisma: PrismaClient,
  phone: string,
  excludeUserId?: number,
) => {
  try {
    // Only search if phone is provided
    if (!phone) {
      return true; // If no phone provided, skip validation
    }

    // Phone is not a unique field, so use findFirst
    const existingUser = await prisma.user.findFirst({
      where: {
        phone: {
          equals: phone,
        },
      },
      select: { id: true },
    });

    // If user exists and it's not the user being updated
    if (existingUser) {
      // If we're checking for a specific user (update scenario)
      if (excludeUserId !== undefined) {
        // User exists but it's a different user - phone conflict
        if (existingUser.id !== Number(excludeUserId)) {
          return false;
        }
        // User exists and it's the same user - no conflict
        return true;
      } else {
        // Creating new user and phone already exists - conflict
        return false;
      }
    }

    // No user with this phone exists - OK
    return true;
  } catch (error) {
    return false;
  }
};

// Password regex: at least one uppercase, one lowercase, one number, and one special character
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;

// User Validation Schemas
export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters long")
    .max(100, "Name cannot exceed 100 characters"),

  email: emailSchema,

  phone: z
    .string()
    .trim()
    .regex(
      /^[\+]?[1-9][\d]{0,15}$/,
      "Phone must be a valid phone number (e.g., +1234567890 or 1234567890)",
    ),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password cannot exceed 128 characters")
    .regex(
      passwordRegex,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)",
    ),

  is_active: z.boolean().default(true),
});

export const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters long")
      .max(100, "Name cannot exceed 100 characters")
      .optional(),

    email: emailSchema.optional(),

    phone: z
      .string()
      .trim()
      .regex(/^[\+]?[1-9][\d]{0,15}$/, "Phone must be a valid phone number")
      .optional(),

    is_active: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string()
    .min(1, 'Current password is required'),

  newPassword: z.string()
    .min(8, 'New password must be at least 8 characters long')
    .max(128, 'New password cannot exceed 128 characters')
    .regex(
      passwordRegex,
      'New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),

  confirmPassword: z.string()
    .optional()
}).refine(
  (data) => !data.confirmPassword || data.newPassword === data.confirmPassword,
  {
    message: 'Confirm password must match new password',
    path: ['confirmPassword']
  }
);

export const userIdSchema = z.object({
  id: z.coerce.number()
    .int()
    .positive()
});

export const userQuerySchema = paginationSchema.extend({
  role: z.string().optional(), // Accept any role name as string (dynamic roles from DB)

  is_active: z.string().optional(),

  search: z
    .string()

    .trim()
    .min(2, "Search term must be at least 2 characters long")
    .max(100, "Search term cannot exceed 100 characters")
    .optional(),

  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "DISABLED"]).optional(),
});
