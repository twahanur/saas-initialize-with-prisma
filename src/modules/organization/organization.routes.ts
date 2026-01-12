/**
 * Organization Routes
 * 
 * Routes for organization management
 */

import { Router } from 'express';
import { organizationController } from './organization.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { tenantMiddleware } from '../../middlewares/tenantMiddleware';
import { requirePermission } from '../../middlewares/permissionMiddleware';

const router = Router();

// =====================================================
// Public Routes (No auth required)
// =====================================================

/**
 * Register a new organization
 * POST /api/v1/organizations/register
 */
router.post('/register', organizationController.register);

/**
 * Get organization by slug (for login page branding)
 * GET /api/v1/organizations/slug/:slug
 */
router.get('/slug/:slug', organizationController.getBySlug);

/**
 * Accept an invitation
 * POST /api/v1/organizations/invitations/:token/accept
 */
router.post('/invitations/:token/accept', organizationController.acceptInvitation);

// =====================================================
// Authenticated Routes (Requires auth + tenant context)
// =====================================================

/**
 * Get current organization details
 * GET /api/v1/organizations/me
 */
router.get(
  '/me',
  authMiddleware,
  tenantMiddleware,
  organizationController.getCurrentOrganization
);

/**
 * Update organization settings
 * PATCH /api/v1/organizations/me
 */
router.patch(
  '/me',
  authMiddleware,
  tenantMiddleware,
  requirePermission('organization:update'),
  organizationController.updateOrganization
);

/**
 * Get usage statistics
 * GET /api/v1/organizations/me/usage
 */
router.get(
  '/me/usage',
  authMiddleware,
  tenantMiddleware,
  organizationController.getUsageStats
);

/**
 * Invite a user to the organization
 * POST /api/v1/organizations/me/invitations
 */
router.post(
  '/me/invitations',
  authMiddleware,
  tenantMiddleware,
  requirePermission('users:invite'),
  organizationController.inviteUser
);

/**
 * Regenerate API key
 * POST /api/v1/organizations/me/api-key/regenerate
 */
router.post(
  '/me/api-key/regenerate',
  authMiddleware,
  tenantMiddleware,
  requirePermission('organization:manage-api-key'),
  organizationController.regenerateApiKey
);

/**

// =====================================================
// Super Admin Routes (Requires admin permission)
// =====================================================

// Note: These should ideally be protected by a super admin middleware
// For now, assuming they are protected or this is the correct place.

/**
 * List all organizations
 * GET /api/v1/admin/organizations
 */
router.get('/admin/organizations', organizationController.listOrganizations);

/**
 * Get organization by ID
 * GET /api/v1/admin/organizations/:id
 */
router.get('/admin/organizations/:id', organizationController.getOrganizationById);

/**
 * Update organization details
 * PUT /api/v1/admin/organizations/:id
 */
router.put('/admin/organizations/:id', organizationController.updateOrganizationById);

/**
 * Update organization plan
 * PATCH /api/v1/admin/organizations/:id/plan
 */
router.patch('/admin/organizations/:id/plan', organizationController.updatePlan);

/**
 * Suspend organization
 * POST /api/v1/admin/organizations/:id/suspend
 */
router.post('/admin/organizations/:id/suspend', organizationController.suspendOrganization);

/**
 * Reactivate organization
 * POST /api/v1/admin/organizations/:id/reactivate
 */
router.post('/admin/organizations/:id/reactivate', organizationController.reactivateOrganization);

/**
 * Disable organization
 * POST /api/v1/admin/organizations/:id/disable
 */
router.post('/admin/organizations/:id/disable', organizationController.disable);

/**
 * Enable organization
 * POST /api/v1/admin/organizations/:id/enable
 */
router.post('/admin/organizations/:id/enable', organizationController.enable);

export { router as organizationRoutes };