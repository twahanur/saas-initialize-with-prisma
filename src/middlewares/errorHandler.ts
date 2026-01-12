import express, { Request, Response, NextFunction } from "express";
import { logError } from "../utils/logger";
import { AppError, isAppError } from "../errors/AppError";
import { ErrorCodes } from "../errors/errorCodes";
import { ZodError } from "zod";

// Access request id via casting to any; avoid TS type augmentation complexities

const mapToAppError = (err: any): AppError => {
  // Already an AppError
  if (isAppError(err)) return err;

  // Zod validation errors
  if (err instanceof ZodError) {
    return AppError.validation("Validation error", err.errors as any, {
      issues: err.errors,
    });
  }

  // Handle invalid JSON/body parser errors
  // body-parser throws a SyntaxError with type 'entity.parse.failed' for bad JSON
  if (
    (err instanceof SyntaxError && /JSON/.test(err.message || "")) ||
    (err && (err as any).type === "entity.parse.failed")
  ) {
    return AppError.badRequest("Invalid JSON body", "INVALID_JSON", {
      cause: err.message,
    });
  }

  // Prisma errors (lazy import to avoid heavy dep at load time)
  // We'll check the code strings to avoid importing @prisma/client/runtime types
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as any).code as string;
    if (code === "P2002") {
      return new AppError({
        message: "Unique constraint violation",
        code: ErrorCodes.DB_CONSTRAINT_VIOLATION,
        statusCode: 409,
        meta: { target: (err as any).meta?.target },
      });
    }
    if (code === "P2025") {
      return new AppError({
        message: "Record not found",
        code: ErrorCodes.DB_RECORD_NOT_FOUND,
        statusCode: 404,
        meta: { cause: (err as any).meta?.cause },
      });
    }
    if (code === "P2003") {
      return new AppError({
        message: "Foreign key constraint failed",
        code: ErrorCodes.DB_FOREIGN_KEY_VIOLATION,
        statusCode: 409,
      });
    }
  }

  // JWT errors
  if (
    err &&
    (err.name === "TokenExpiredError" || err.code === "TOKEN_EXPIRED")
  ) {
    return new AppError({
      message: "Authentication failed: Token expired",
      code: ErrorCodes.TOKEN_EXPIRED,
      statusCode: 401,
    });
  }
  if (err && err.name === "JsonWebTokenError") {
    return AppError.unauthorized("Authentication failed: Invalid token");
  }

  // Fallback
  return AppError.internal(
    err?.message || "Something went wrong",
    ErrorCodes.INTERNAL_ERROR,
    undefined,
    err,
  );
};

const errorHandler: express.ErrorRequestHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const appErr = mapToAppError(err);
  const status = appErr.statusCode || 500;
  const message = appErr.message || "Something went wrong";
  const code = appErr.code || ErrorCodes.INTERNAL_ERROR;
  const requestId = (req as any).id || (req as any).requestId;

  // Log the error with context
  logError(appErr as any, {
    status,
    code,
    requestId,
    method: req.method,
    url: req.url,
    userAgent: req.get("User-Agent"),
    ip: req.ip,
    body: req.body,
    params: req.params,
    query: req.query,
    meta: appErr.meta,
  });

  // Build standardized response
  const responseBody: any = {
    success: false,
    message,
    code,
    ...(requestId && { requestId }),
    ...(appErr.meta && { meta: appErr.meta }),
  };

  // In development, include stack to help debugging
  if (process.env.NODE_ENV === "development" && appErr.stack) {
    responseBody.stack = appErr.stack;
  }

  res.status(status).json(responseBody);
};

export default errorHandler;
