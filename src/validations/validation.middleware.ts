import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema, ZodError } from 'zod';

// Custom error formatting for Zod
export const formatZodError = (error: ZodError) => {
  return error.errors.map((err) => ({
    field: err.path.join('.'),
    message: err.message,
    value: err.code === 'invalid_type' ? err.received : undefined
  }));
};

// Validation middleware factory
export const validate = (schema: ZodSchema, target: 'body' | 'params' | 'query' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const dataToValidate = req[target];
      const validatedData = schema.parse(dataToValidate);

      // Replace the original data with the validated and sanitized data
      // For query, we can assign to it even though TypeScript marks it as readonly
      (req as any)[target] = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = formatZodError(error);
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: validationErrors
        });
      }
      
      return res.status(500).json({
        success: false,
        message: 'Internal validation error'
      });
    }
  };
};

// Validate request body
export const validateBody = (schema: ZodSchema) => validate(schema, 'body');

// Validate URL parameters
export const validateParams = (schema: ZodSchema) => validate(schema, 'params');

// Validate query parameters
export const validateQuery = (schema: ZodSchema) => validate(schema, 'query');

// Combined validation for multiple targets
export const validateRequest = (schemas: {
  body?: ZodSchema;
  params?: ZodSchema;
  query?: ZodSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: any[] = [];

    // Validate body
    if (schemas.body) {
      try {
        const validatedData = schemas.body.parse(req.body);
        req.body = validatedData;
      } catch (error) {
        if (error instanceof ZodError) {
          errors.push(...formatZodError(error).map(err => ({
            target: 'body',
            ...err
          })));
        }
      }
    }

    // Validate params
    if (schemas.params) {
      try {
        const validatedData = schemas.params.parse(req.params);
        req.params = validatedData;
      } catch (error) {
        if (error instanceof ZodError) {
          errors.push(...formatZodError(error).map(err => ({
            target: 'params',
            ...err
          })));
        }
      }
    }

    // Validate query
    if (schemas.query) {
      try {
        schemas.query.parse(req.query);
      } catch (error) {
        if (error instanceof ZodError) {
          errors.push(...formatZodError(error).map(err => ({
            target: 'query',
            ...err
          })));
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  };
};

// Validation error handler
export const handleValidationError = (error: any, req: Request, res: Response, next: NextFunction) => {
  if (error instanceof ZodError) {
    const validationErrors = formatZodError(error);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: validationErrors
    });
  }
  
  next(error);
};
