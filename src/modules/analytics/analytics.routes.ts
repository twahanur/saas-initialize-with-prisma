import { Router } from 'express';
import { analyticsController } from './analytics.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { superAdminMiddleware } from '../../middlewares/superAdminMiddleware';

const router = Router();

// All analytics routes require Super Admin privileges
router.use(authMiddleware, superAdminMiddleware);

router.get('/overview', analyticsController.getOverviewStats);
router.get('/growth', analyticsController.getGrowthStats);
router.get('/revenue', analyticsController.getRevenueStats);

export { router as analyticsRoutes };
