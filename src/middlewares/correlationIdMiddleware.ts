import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

// Attaches a stable correlation / request ID to every incoming request.
// Uses existing x-request-id header if provided, otherwise generates a UUID.
export function correlationIdMiddleware(req: Request, _res: Response, next: NextFunction) {
  const headerId = req.headers['x-request-id'];
  const requestId = (Array.isArray(headerId) ? headerId[0] : headerId) || randomUUID();
  (req as any).id = requestId; // store as loose property to avoid TS augmentation complexity
  (req as any).requestId = requestId;
  next();
}

export default correlationIdMiddleware;
