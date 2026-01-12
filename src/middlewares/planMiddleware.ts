import { Request, Response, NextFunction } from 'express';
import { subscriptionService } from '../modules/organization/subscription.service';
import { AppError } from '../errors/AppError';

/**
 * Middleware to require a specific feature enabled in the organization's plan
 */
export const requirePlanFeature = (featureKey: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const orgId = (req as any).user?.organizationId || (req as any).organizationId;

    if (!orgId) {
      return next(AppError.forbidden('Organization context required'));
    }

    try {
      const hasAccess = await subscriptionService.checkFeatureAccess(orgId, featureKey);

      if (!hasAccess) {
        return next(AppError.forbidden(`Your current plan does not include the '${featureKey}' feature. Please upgrade.`));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
