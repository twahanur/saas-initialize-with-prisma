import { Router } from 'express';
import { subscriptionController } from './subscription.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { superAdminMiddleware } from '../../middlewares/superAdminMiddleware';
import { requirePermission } from '../../middlewares/permissionMiddleware';

const router = Router();

// =====================================================
// Public Routes
// =====================================================

/**
 * List available plans
 * GET /api/v1/subscriptions/plans
 */
router.get('/plans', subscriptionController.getPlans);

/**
 * Validate a coupon
 * POST /api/v1/subscriptions/coupons/validate
 */
router.post('/coupons/validate', subscriptionController.validateCoupon);

/**
 * Calculate pricing
 * POST /api/v1/subscriptions/calculate-price
 */
router.post('/calculate-price', subscriptionController.calculatePrice);

// =====================================================
// Tenant Protected Routes
// =====================================================

/**
 * Purchase plan manually
 * POST /api/v1/subscriptions/purchase/manual
 */
router.post('/purchase/manual', authMiddleware, subscriptionController.manualPurchase);

/**
 * Get payment history
 * GET /api/v1/subscriptions/history
 */
router.get('/history', authMiddleware, subscriptionController.getPaymentHistory);

// =====================================================
// Admin Routes (Landlord Super Admin)
// =====================================================

/**
 * List all plans (Admin)
 * GET /api/v1/admin/plans
 */
router.get(
  '/admin/plans',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.getAllPlans
);

/**
 * Create a plan
 * POST /api/v1/admin/plans
 */
router.post(
  '/admin/plans',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.createPlan
);

/**
 * Update a plan
 * PUT /api/v1/admin/plans/:id
 */
router.put(
  '/admin/plans/:id',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.updatePlan
);

/**
 * Delete a plan
 * DELETE /api/v1/admin/plans/:id
 */
router.delete(
  '/admin/plans/:id',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.deletePlan
);

/**
 * Enable a plan
 * POST /api/v1/admin/plans/:id/enable
 */
router.post(
  '/admin/plans/:id/enable',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.enablePlan
);

/**
 * Disable a plan
 * POST /api/v1/admin/plans/:id/disable
 */
router.post(
  '/admin/plans/:id/disable',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.disablePlan
);

/**
 * Create a coupon
 * POST /api/v1/admin/coupons
 */
router.post(
  '/admin/coupons',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.createCoupon
);

/**
 * List all coupons
 * GET /api/v1/admin/coupons
 */
router.get(
  '/admin/coupons',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.listCoupons
);

/**
 * Update a coupon
 * PUT /api/v1/admin/coupons/:id
 */
router.put(
  '/admin/coupons/:id',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.updateCoupon
);

/**
 * Delete a coupon
 * DELETE /api/v1/admin/coupons/:id
 */
router.delete(
  '/admin/coupons/:id',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.deleteCoupon
);

/**
 * Enable a coupon
 * POST /api/v1/admin/coupons/:id/enable
 */
router.post(
  '/admin/coupons/:id/enable',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.enableCoupon
);

/**
 * Disable a coupon
 * POST /api/v1/admin/coupons/:id/disable
 */
router.post(
  '/admin/coupons/:id/disable',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.disableCoupon
);

/**
 * List all payments (filterable by status)
 * GET /api/v1/admin/payments?status=PENDING
 */
router.get(
  '/admin/payments',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.getPayments
);

/**
 * Approve payment
 */
router.post(
  '/admin/payments/:id/approve',
  authMiddleware,
  requirePermission('payments.approve'),
  subscriptionController.approvePayment
);

/**
 * Reject payment
 */
router.post(
  '/admin/payments/:id/reject',
  authMiddleware,
  requirePermission('payments.reject'),
  subscriptionController.rejectPayment
);

/**
 * Assign Plan
 */
router.post(
  '/admin/organizations/assign-plan',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.assignPlan
);

/**
 * Download Invoice (Admin)
 */
router.get(
  '/admin/payments/:id/invoice',
  authMiddleware,
  superAdminMiddleware,
  subscriptionController.downloadInvoice
);

/**
 * Download Invoice (Tenant)
 */
router.get(
  '/payments/:id/invoice',
  authMiddleware,
  subscriptionController.downloadInvoice
);

export { router as subscriptionRoutes };
