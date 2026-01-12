import { Response } from 'express';
import { ApiResponse, PaginatedResponse, PaginationMeta } from '../types';

interface SendResponseOptions<T = any> {
  res: Response;
  statusCode?: number;
  success?: boolean;
  message: string;
  data?: T;
  pagination?: PaginationMeta;
  errors?: any[];
  code?: string; // Stable machine-readable code e.g. AUTH_INVALID, VALIDATION_ERROR
  requestId?: string; // Correlation ID for tracing
  meta?: Record<string, any>; // Extra metadata (timing, counts, etc.)
}

/**
 * Reusable function to send standardized API responses
 * @param options - Response options
 */
export function sendResponse<T = any>(options: SendResponseOptions<T>): void {
  const {
    res,
    statusCode = 200,
    success = true,
    message,
    data,
    pagination,
    errors,
    code,
    requestId,
    meta,
  } = options;

  // If pagination is provided, send paginated response
  if (pagination) {
    const paginatedResponse: PaginatedResponse<T> = {
      success,
      message,
      data: data as T[],
      pagination,
      ...(code && { code }),
      ...(requestId && { requestId }),
      ...(meta && { meta }),
      ...(errors && { errors }),
    } as any; // allow extended fields
    res.status(statusCode).json(paginatedResponse);
    return;
  }

  // Regular API response
  const response: ApiResponse<T> & {
    code?: string;
    requestId?: string;
    errors?: any[];
    meta?: Record<string, any>;
  } = {
    success,
    message,
    ...(data && { data }),
    ...(errors && { errors }),
    ...(code && { code }),
    ...(requestId && { requestId }),
    ...(meta && { meta }),
  };

  res.status(statusCode).json(response);
}

/**
 * Helper function for success responses
 */
export function sendSuccess<T = any>(
  res: Response,
  message: string,
  data?: T,
  statusCode: number = 200,
): void {
  sendResponse({
    res,
    statusCode,
    success: true,
    message,
    data,
  });
}

/**
 * Helper function for error responses
 */
export function sendError(
  res: Response,
  message: string,
  statusCode: number = 500,
  errors?: any[],
  code?: string,
  requestId?: string,
  meta?: Record<string, any>,
): void {
  sendResponse({
    res,
    statusCode,
    success: false,
    message,
    errors,
    code,
    requestId,
    meta,
  });
}

/**
 * Helper function for paginated success responses
 */
export function sendPaginatedSuccess<T = any>(
  res: Response,
  message: string,
  data: T,
  pagination: PaginationMeta,
  statusCode: number = 200,
  meta?: Record<string, any>,
): void {
  sendResponse({
    res,
    statusCode,
    success: true,
    message,
    data: data as any,
    pagination,
    meta,
  });
}

/**
 * Helper function for created responses (201)
 */
export function sendCreated<T = any>(
  res: Response,
  message: string,
  data?: T
): void {
  sendSuccess(res, message, data, 201);
}

/**
 * Helper function for not found responses (404)
 */
export function sendNotFound(
  res: Response,
  message: string = "Resource not found",
  code: string = "NOT_FOUND",
  requestId?: string,
): void {
  sendError(res, message, 404, undefined, code, requestId);
}

/**
 * Helper function for bad request responses (400)
 */
export function sendBadRequest(
  res: Response,
  message: string,
  errors?: any[],
  code: string = "BAD_REQUEST",
  requestId?: string,
): void {
  sendError(res, message, 400, errors, code, requestId);
}

/**
 * Helper function for unauthorized responses (401)
 */
export function sendUnauthorized(
  res: Response,
  message: string = "Authentication failed",
  code: string = "AUTH_UNAUTHORIZED",
  requestId?: string,
): void {
  sendError(res, message, 401, undefined, code, requestId);
}

/**
 * Helper function for forbidden responses (403)
 */
export function sendForbidden(
  res: Response,
  message: string = "Access forbidden",
  code: string = "AUTH_FORBIDDEN",
  requestId?: string,
): void {
  sendError(res, message, 403, undefined, code, requestId);
}

/**
 * Helper function for conflict responses (409)
 */
export function sendConflict(
  res: Response,
  message: string,
  code: string = "CONFLICT",
  requestId?: string,
): void {
  sendError(res, message, 409, undefined, code, requestId);
}

/**
 * Helper function for validation error responses (422)
 */
export function sendValidationError(
  res: Response,
  message: string,
  errors?: any[],
  code: string = "VALIDATION_ERROR",
  requestId?: string,
): void {
  sendError(res, message, 422, errors, code, requestId);
}

