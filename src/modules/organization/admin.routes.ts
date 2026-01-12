/**
 * Super Admin Organization Routes
 * 
 * Routes for super admin to manage all organizations
 */

import { Router } from 'express';
import { organizationController } from './organization.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { superAdminMiddleware } from '../../middlewares/superAdminMiddleware';

const router = Router();

// All routes require super admin authentication
router.use(authMiddleware);
router.use(superAdminMiddleware);

/**
 * List all organizations
 * GET /api/v1/admin/organizations
 */
router.get('/', organizationController.listOrganizations);

/**
 * Get organization by ID
 * GET /api/v1/admin/organizations/:id
 */
router.get('/:id', organizationController.getOrganizationById);

/**
 * Update organization plan
 * PATCH /api/v1/admin/organizations/:id/plan
 */
router.patch('/:id/plan', organizationController.updatePlan);

/**
 * Suspend organization
 * POST /api/v1/admin/organizations/:id/suspend
 */
router.post('/:id/suspend', organizationController.suspendOrganization);

/**
 * Reactivate organization
 * POST /api/v1/admin/organizations/:id/reactivate
 */
router.post('/:id/reactivate', organizationController.reactivateOrganization);

export { router as adminOrganizationRoutes };

/**
 * Disable organization
 * POST /api/v1/admin/organizations/:id/disable
 */
router.post('/:id/disable', organizationController.disable);

/**
 * Enable organization
 * POST /api/v1/admin/organizations/:id/enable
 */
router.post('/:id/enable', organizationController.enable);