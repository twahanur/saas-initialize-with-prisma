// Express Request Extension for Authentication
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        userId: string;
        email: string;
        name: string;
        roles: string[];
        permissions: string[];
        isSuperAdmin?: boolean;
      };
      isSuperAdmin?: boolean;
      tenantPrisma?: any; // Should be PrismaClient from @prisma/client/tenant
      tenantSlug?: string;
    }
  }
}

// Cloudinary Types
export interface CloudinaryUploadResult {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  tags: string[];
  bytes: number;
  type: string;
  etag: string;
  placeholder: boolean;
  url: string;
  secure_url: string;
  folder?: string;
  access_mode: string;
  original_filename: string;
}

export interface ImageUploadResponse {
  url: string;
  public_id: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

// Email Provider Types
export enum EmailProvider {
  NODEMAILER = "nodemailer",
  MAILGUN = "mailgun",
  SENDGRID = "sendgrid",
}

// Address Types
export interface CreateAddressDTO {
  user_id?: number;
  customer_id?: number;
  division: string;
  city: string;
  thana: string;
  post: string;
  street: string;
  zone_id?: number;
  geo_lat?: number;
  geo_lng?: number;
}

export interface UpdateAddressDTO {
  division?: string;
  city?: string;
  thana?: string;
  post?: string;
  street?: string;
  zone_id?: number;
  geo_lat?: number;
  geo_lng?: number;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  code?: string;
  requestId?: string;
  errors?: any[];
  meta?: Record<string, any>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  message: string;
  data: T[];
  pagination: PaginationMeta;
  code?: string;
  requestId?: string;
  errors?: any[];
  meta?: Record<string, any>;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: "asc" | "desc";
  sortBy?: string;
}
