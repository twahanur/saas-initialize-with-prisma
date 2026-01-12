import { Request, Response, NextFunction } from 'express';
import { subscriptionService } from './subscription.service';
import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';

export class SubscriptionController {
  /**
   * List all available plans
   */
  async getPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await subscriptionService.listPlans();
      res.json({ success: true, data: plans });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Validate a coupon code
   */
  async validateCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const { code, amount } = req.body;
      if (!code) throw AppError.badRequest('Coupon code is required');
      
      const coupon = await subscriptionService.validateCoupon(code, amount || 0);
      res.json({ success: true, data: coupon });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Calculate pricing with discounts
   */
  async calculatePrice(req: Request, res: Response, next: NextFunction) {
    try {
      const { planId, cycle, couponCode } = req.body;
      if (!planId || !cycle) throw AppError.badRequest('planId and cycle are required');

      const result = await subscriptionService.calculateFinalPrice(planId, cycle, couponCode);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // =====================================================
  // Landlord Admin Operations (Plans)
  // =====================================================

  async getAllPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await subscriptionService.getAllPlansForAdmin();
      res.json({ success: true, data: plans });
    } catch (error) {
       next(error);
    }
  }

  async createPlan(req: Request, res: Response, next: NextFunction) {
    try {
       // Allow extra fields but ensure validation is handled in service or here if needed
       // Assuming service handles basic validation
       const plan = await subscriptionService.createPlan(req.body);
       res.status(201).json({ success: true, data: plan });
    } catch (error) {
       next(error);
    }
  }

  async updatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const plan = await subscriptionService.updatePlan(Number(id), req.body);
      res.json({ success: true, data: plan });
    } catch (error) {
      next(error);
    }
  }

  async deletePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await subscriptionService.deletePlan(Number(id));
      res.json({ success: true, message: 'Subscription plan deleted successfully' });
    } catch (error: any) {
        if (error.code === 'P2025') {
          throw AppError.notFound('Plan not found');
      }
      next(error);
    }
  }

  async enablePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const plan = await subscriptionService.togglePlanStatus(Number(id), true);
      res.json({ success: true, message: 'Plan enabled successfully', data: plan });
    } catch (error: any) {
       if (error.code === 'P2025') {
          throw AppError.notFound('Plan not found');
      }
      next(error);
    }
  }

  async disablePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const plan = await subscriptionService.togglePlanStatus(Number(id), false);
      res.json({ success: true, message: 'Plan disabled successfully', data: plan });
    } catch (error: any) {
        if (error.code === 'P2025') {
          throw AppError.notFound('Plan not found');
      }
      next(error);
    }
  }

  // =====================================================
  // Landlord Admin Operations (Coupons)
  // =====================================================

  async createCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const { code, discountType, discountValue, expiresAt, maxUses, minPurchase, maxDiscount } = req.body;
      
      const coupon = await prisma.coupon.create({
        data: {
          code,
          discountType,
          discountValue,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          maxUses,
          minPurchase,
          maxDiscount,
        },
      });

      res.status(201).json({ success: true, data: coupon });
    } catch (error) {
      next(error);
    }
  }


  async listCoupons(req: Request, res: Response, next: NextFunction) {
    try {
      const coupons = await prisma.coupon.findMany({
        orderBy: { createdAt: 'desc' },
      });
      res.json({ success: true, data: coupons });
    } catch (error) {
      next(error);
    }
  }

  async updateCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { code, discountType, discountValue, expiresAt, maxUses, minPurchase, maxDiscount, isActive } = req.body;

      // Check if coupon exists
      const existingCoupon = await prisma.coupon.findUnique({
        where: { id: Number(id) },
      });

      if (!existingCoupon) {
        throw AppError.notFound('Coupon not found');
      }

      // Check for code uniqueness if code is being updated
      if (code && code !== existingCoupon.code) {
        const duplicate = await prisma.coupon.findUnique({
          where: { code },
        });
        if (duplicate) {
          throw AppError.badRequest('Coupon code already exists');
        }
      }

      const coupon = await prisma.coupon.update({
        where: { id: Number(id) },
        data: {
          code,
          discountType,
          discountValue,
          expiresAt: expiresAt ? new Date(expiresAt) : expiresAt === null ? null : undefined, // Handle null explicitly to clear date
          maxUses,
          minPurchase,
          maxDiscount,
          isActive
        },
      });

      res.json({ success: true, data: coupon });
    } catch (error) {
      next(error);
    }
  }

  async deleteCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      
      await prisma.coupon.delete({
        where: { id: Number(id) },
      });

      res.json({ success: true, message: 'Coupon deleted successfully' });
    } catch (error: any) {
        // Handle record not found for delete gracefully or let global error handler catch it
      if (error.code === 'P2025') {
          throw AppError.notFound('Coupon not found');
      }
      next(error);
    }
  }

  async enableCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const coupon = await prisma.coupon.update({
        where: { id: Number(id) },
        data: { isActive: true },
      });

      res.json({ success: true, message: 'Coupon enabled successfully', data: coupon });
    } catch (error: any) {
       if (error.code === 'P2025') {
          throw AppError.notFound('Coupon not found');
      }
      next(error);
    }
  }

  async disableCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const coupon = await prisma.coupon.update({
        where: { id: Number(id) },
        data: { isActive: false },
      });

      res.json({ success: true, message: 'Coupon disabled successfully', data: coupon });
    } catch (error: any) {
        if (error.code === 'P2025') {
          throw AppError.notFound('Coupon not found');
      }
      next(error);
    }
  }

  // =====================================================
  // Manual Payment Operations
  // =====================================================

  /**
   * Tenant: Purchase plan manually
   */
  async manualPurchase(req: Request, res: Response, next: NextFunction) {
    try {
      const { planId, cycle, transactionReference, proofUrl } = req.body;
      const organizationId = req.user?.organizationId;

      if (!organizationId) throw AppError.unauthorized('User does not belong to an organization');
      if (!planId || !cycle || !transactionReference) {
        throw AppError.badRequest('Missing required fields: planId, cycle, transactionReference');
      }

      const result = await subscriptionService.initiateManualPayment(
        Number(organizationId),
        Number(planId),
        cycle,
        transactionReference,
        proofUrl
      );

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Tenant: Get payment history
   */
  async getPaymentHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = req.user?.organizationId;
      if (!organizationId) throw AppError.unauthorized('User does not belong to an organization');

      const history = await subscriptionService.getOrganizationPayments(Number(organizationId));
      res.json({ success: true, data: history });
    } catch (error) {
      next(error);
    }
  }

  // =====================================================
  // Landlord Admin Operations (Payments)
  // =====================================================

  /**
   * Admin: List all payments (with optional status filter)
   */
  async getPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.query;
      const payments = await subscriptionService.getAllPayments({ 
        status: status as 'PENDING' | 'PAID' | 'REJECTED' | 'CANCELLED' | undefined 
      });
      res.json({ success: true, data: payments });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Approve payment
   */
  async approvePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const adminUserId = req.user?.id;
      if (!adminUserId) throw AppError.unauthorized('Admin ID required');

      const result = await subscriptionService.approvePayment(Number(id), Number(adminUserId));
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Reject payment
   */
  async rejectPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const adminUserId = req.user?.id;
      if (!adminUserId) throw AppError.unauthorized('Admin ID required');

      const result = await subscriptionService.rejectPayment(Number(id), reason || 'Rejected by admin', Number(adminUserId));
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Assign plan manually
   */
  async assignPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { organizationId, planId, cycle } = req.body;
      const adminUserId = req.user?.id;

      if (!organizationId || !planId || !cycle) throw AppError.badRequest('Missing required fields');
      if (!adminUserId) throw AppError.unauthorized('Admin ID required');

      const result = await subscriptionService.manualPlanAssignment(
        Number(organizationId),
        Number(planId),
        cycle,
        Number(adminUserId)
      );

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // =====================================================
  // Invoice Management
  // =====================================================

  /**
   * Download Invoice PDF
   * GET /api/v1/payments/:id/invoice
   */
  async downloadInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const payment = await subscriptionService.getPaymentById(Number(id));

      // Authorization Check
      // If user is ADMIN, they can download any invoice
      // If user is TENANT, they can only download their own invoice
      if (!req.user?.isSuperAdmin) {
        if (req.user?.organizationId !== payment.organizationId) {
          throw AppError.forbidden("You are not authorized to view this invoice");
        }
      }

      // Check if invoice generation is applicable (e.g. only for PAID status?)
      // For now, allow generating for any existing payment log if needed, as Pro-forma invoice?
      // Or restrict to PAID/PENDING.
      
      const { generateInvoicePdf } = require('../../utils/invoiceGenerator');
      
      const invoiceData = {
        invoiceNumber: payment.invoiceNumber || `INV-${payment.id}`,
        date: payment.createdAt,
        dueDate: payment.startDate, // Or some logic
        status: payment.status,
        organization: {
          name: payment.organization.name,
          email: payment.organization.email,
          // address: payment.organization.address // If address exists in organization
        },
        items: [
          {
            description: `Subscription Plan: ${payment.plan.name} (${payment.billingCycle})`,
            quantity: 1,
            amount: Number(payment.amount) * 100 // Convert to cents for the generator if needed, but generator used formatting logic. 
                       // Wait, generator implementation: formatCurrency(item.amount, css) -> (cents / 100).toFixed(2)
                       // So if payment.amount is 500.00 (Decimal), passed as number 500.
                       // So we need to pass 500 * 100 = 50000 cents.
          }
        ],
        subtotal: Number(payment.amount) * 100, 
        // tax: 0, 
        total: Number(payment.amount) * 100,
        currency: payment.currency
      };

      generateInvoicePdf(invoiceData, res);

    } catch (error) {
      next(error);
    }
  }
}

export const subscriptionController = new SubscriptionController();
