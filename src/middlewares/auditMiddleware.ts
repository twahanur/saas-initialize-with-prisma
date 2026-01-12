import { Request, Response, NextFunction } from "express";
import auditService from "../modules/audit/audit.service";

/**
 * Middleware to attach audit context to request
 * This should be placed after authentication middleware
 */
export const auditContextMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Extract and attach audit context to request for easy access
  (req as any).auditContext = auditService.extractContext(req);
  next();
};

/**
 * Helper to get audit context from request
 */
export const getAuditContext = (req: Request) => {
  return (req as any).auditContext || auditService.extractContext(req);
};
