import { Request, Response, NextFunction } from 'express';

// Simple helper to reduce repetitive try/catch in controllers.
// Pass an async route handler; it will forward any thrown error to the global error handler.
export const wrapAsync = <TReq extends Request = Request, TRes extends Response = Response>(
  fn: (req: TReq, res: TRes, next: NextFunction) => Promise<any>
) => {
  return (req: TReq, res: TRes, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export default wrapAsync;
