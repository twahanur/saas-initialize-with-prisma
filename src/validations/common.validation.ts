import { z } from 'zod';

// Common validation schemas that can be reused across entities

// Pagination Schema
export const paginationSchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .default(1)
    .optional(),
  
  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10)
    .optional(),
  
  sort: z.enum(['asc', 'desc'])
    .default('desc')
    .optional(),
  
  sortBy: z.string()
    .trim()
    .min(1)
    .max(50)
    .default('created_at')
    .optional()
});

// Date Range Schema
export const dateRangeSchema = z.object({
  from_date: z.string()
    .datetime()
    .optional(),
  
  to_date: z.string()
    .datetime()
    .optional()
}).refine(
  (data) => {
    if (!data.from_date || !data.to_date) return true;
    return new Date(data.to_date) >= new Date(data.from_date);
  },
  {
    message: 'To date must be after from date',
    path: ['to_date']
  }
);

// Search Schema
export const searchSchema = z.object({
  search: z.string()
    .trim()
    .min(2)
    .max(100)
    .optional()
});

// Active Status Schema
export const activeStatusSchema = z.object({
  is_active: z.boolean()
    .optional()
});

// ID Parameter Schema
export const idParamSchema = z.object({
  id: z.coerce.number()
    .int()
    .positive()
});

// Slug Parameter Schema
export const slugParamSchema = z.object({
  slug: z.string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens')
});

// File Upload Schema
export const fileUploadSchema = z.object({
  filename: z.string()
    .trim()
    .min(1)
    .max(255),
  
  mimetype: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']),
  
  size: z.number()
    .int()
    .positive()
    .max(10 * 1024 * 1024, 'File size cannot exceed 10MB')
});

// Coordinates Schema
export const coordinatesSchema = z.object({
  latitude: z.number()
    .min(-90)
    .max(90),
  
  longitude: z.number()
    .min(-180)
    .max(180)
});

// Time Schema (HH:MM format)
export const timeSchema = z.string()
  .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Time must be in HH:MM format (24-hour)');

// URL Schema
export const urlSchema = z.string()
  .url('URL must be a valid URI');

// Phone Number Schema
export const phoneSchema = z.string()
  .trim()
  .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Phone must be a valid phone number');

// Email Schema
export const emailSchema = z.string()
  .trim()
  .email('Email must be a valid email address')
  .transform(val => val.toLowerCase());
