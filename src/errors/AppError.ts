export interface AppErrorOptions {
  code?: string; // Stable application error code (e.g. AUTH_INVALID, USER_NOT_FOUND)
  statusCode?: number; // HTTP status code
  message: string; // Human readable message
  isOperational?: boolean; // Marks expected vs programmer error
  cause?: Error; // Original error cause
  meta?: Record<string, any>; // Additional metadata (ids, counts, etc.)
}

export class AppError extends Error {
  public readonly code?: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly meta?: Record<string, any>;
  public readonly cause?: Error;

  constructor(options: AppErrorOptions) {
    super(options.message);
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode || 500;
    this.isOperational = options.isOperational !== false; // default true
    this.meta = options.meta;
    this.cause = options.cause;
    // Maintains proper stack trace for where our error was thrown (only on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  static badRequest(
    message: string,
    code: string = "BAD_REQUEST",
    meta?: Record<string, any>,
  ) {
    return new AppError({ message, code, statusCode: 400, meta });
  }
  static unauthorized(
    message: string = "Authentication failed",
    code: string = "AUTH_UNAUTHORIZED",
    meta?: Record<string, any>,
  ) {
    return new AppError({ message, code, statusCode: 401, meta });
  }
  static forbidden(
    message: string = "Access forbidden",
    code: string = "AUTH_FORBIDDEN",
    meta?: Record<string, any>,
  ) {
    return new AppError({ message, code, statusCode: 403, meta });
  }
  static notFound(
    message: string = "Resource not found",
    code: string = "NOT_FOUND",
    meta?: Record<string, any>,
  ) {
    return new AppError({ message, code, statusCode: 404, meta });
  }
  static conflict(
    message: string,
    code: string = "CONFLICT",
    meta?: Record<string, any>,
  ) {
    return new AppError({ message, code, statusCode: 409, meta });
  }
  static gone(
    message: string = "Resource no longer available",
    code: string = "GONE",
    meta?: Record<string, any>,
  ) {
    return new AppError({ message, code, statusCode: 410, meta });
  }
  static validation(
    message: string = "Validation error",
    errors?: any[],
    meta?: Record<string, any>,
  ) {
    return new AppError({
      message,
      code: "VALIDATION_ERROR",
      statusCode: 422,
      meta: { ...meta, errors },
    });
  }
  static internal(
    message: string = "Internal server error",
    code: string = "INTERNAL_ERROR",
    meta?: Record<string, any>,
    cause?: Error,
  ) {
    return new AppError({ message, code, statusCode: 500, meta, cause });
  }
}

export function isAppError(err: any): err is AppError {
  return err instanceof AppError;
}
