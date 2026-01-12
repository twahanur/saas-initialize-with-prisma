import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';
import { Decimal } from '../../../node_modules/@prisma/client/landlord/runtime/library';

export class SubscriptionService {
  /**
   * List all public subscription plans
   */
  async listPlans() {
    return prisma.subscriptionPlan.findMany({
      where: { isActive: true, isPublic: true },
      include: { features: true },
    });
  }

  /**
   * Admin: List all subscription plans
   */
  async getAllPlansForAdmin() {
    return prisma.subscriptionPlan.findMany({
      include: { features: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Admin: Create a new subscription plan
   */
  async createPlan(data: any) {
    const { name, slug, description, priceMonthly, priceYearly, priceOneTime, maxUsers, maxCustomers, maxStorage, isPublic, features } = data;

    // Check compliance
    const existing = await prisma.subscriptionPlan.findFirst({ where: { OR: [{ slug }, { name }] } });
    if (existing) throw AppError.badRequest('Plan with this name or slug already exists');

    return prisma.subscriptionPlan.create({
      data: {
        name,
        slug,
        description,
        priceMonthly,
        priceYearly,
        priceOneTime,
        maxUsers,
        maxCustomers,
        maxStorage,
        isPublic,
        isActive: true,
        features: {
          create: features // Expecting array of {name, key, value, description}
        }
      },
      include: { features: true }
    });
  }

  /**
   * Admin: Update a subscription plan
   */
  async updatePlan(id: number, data: any) {
    const { name, slug, description, priceMonthly, priceYearly, priceOneTime, maxUsers, maxCustomers, maxStorage, isPublic, features } = data;

    const plan = await prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!plan) throw AppError.notFound('Plan not found');

    if (name || slug) {
       const confirm = await prisma.subscriptionPlan.findFirst({ 
          where: { 
             OR: [{ slug }, { name }],
             NOT: { id }
          } 
       });
       if (confirm) throw AppError.badRequest('Plan with this name or slug already exists');
    }

    // Transaction to update plan and replace features if provided
    return prisma.$transaction(async (tx) => {
      const updatedPlan = await tx.subscriptionPlan.update({
        where: { id },
        data: {
          name,
          slug,
          description,
          priceMonthly,
          priceYearly,
          priceOneTime,
          maxUsers,
          maxCustomers,
          maxStorage,
          isPublic
        }
      });

      if (features) {
        // Delete existing features and re-create them simplified approach
        // Or upsert? Re-creating is safer for full sync
        await tx.planFeature.deleteMany({ where: { planId: id } });
        if (features.length > 0) {
           await tx.planFeature.createMany({
              data: features.map((f: any) => ({
                 planId: id,
                 name: f.name,
                 key: f.key,
                 value: f.value,
                 description: f.description
              }))
           });
        }
      }

      return tx.subscriptionPlan.findUnique({ 
         where: { id },
         include: { features: true }
      });
    });
  }

  /**
   * Admin: Delete a plan
   */
  async deletePlan(id: number) {
     const plan = await prisma.subscriptionPlan.findUnique({ where: { id }, include: { organizations: true } });
     if (!plan) throw AppError.notFound('Plan not found');
     
     if (plan.organizations.length > 0) {
        throw AppError.badRequest('Cannot delete plan that has subscribed organizations. Disable it instead.');
     }

     return prisma.subscriptionPlan.delete({ where: { id } });
  }

  /**
   * Admin: Toggle plan status
   */
  async togglePlanStatus(id: number, isActive: boolean) {
     const plan = await prisma.subscriptionPlan.findUnique({ where: { id } });
     if (!plan) throw AppError.notFound('Plan not found');

     return prisma.subscriptionPlan.update({
        where: { id },
        data: { isActive }
     });
  }

  /**
   * Get plan details by slug
   */
  async getPlanBySlug(slug: string) {
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { slug },
      include: { features: true },
    });
    if (!plan) throw AppError.notFound('Plan not found');
    return plan;
  }

  /**
   * Validate a coupon code and return its details
   */
  async validateCoupon(code: string, amount: number) {
    const coupon = await prisma.coupon.findUnique({
      where: { code, isActive: true },
    });

    if (!coupon) {
      throw AppError.notFound('Invalid or inactive coupon code');
    }

    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw AppError.badRequest('Coupon has expired');
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      throw AppError.badRequest('Coupon usage limit reached');
    }

    if (coupon.minPurchase && Number(coupon.minPurchase) > amount) {
      throw AppError.badRequest(`Minimum purchase of ${coupon.minPurchase} required for this coupon`);
    }

    return coupon;
  }

  /**
   * Calculate final price after applying coupon
   */
  async calculateFinalPrice(planId: number, cycle: 'MONTHLY' | 'YEARLY', couponCode?: string) {
    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw AppError.notFound('Plan not found');

    let basePrice = cycle === 'MONTHLY' ? Number(plan.priceMonthly) : Number(plan.priceYearly);
    let discount = 0;

    if (couponCode) {
      const coupon = await this.validateCoupon(couponCode, basePrice);
      if (coupon.discountType === 'PERCENTAGE') {
        discount = (basePrice * Number(coupon.discountValue)) / 100;
        if (coupon.maxDiscount && discount > Number(coupon.maxDiscount)) {
          discount = Number(coupon.maxDiscount);
        }
      } else {
        discount = Number(coupon.discountValue);
      }
    }

    const finalPrice = Math.max(0, basePrice - discount);
    return {
      basePrice,
      discount,
      finalPrice,
      cycle,
    };
  }

  /**
   * Check if an organization has a specific feature enabled in its plan
   */
  async checkFeatureAccess(organizationId: number, featureKey: string) {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        plan: {
          include: { features: true },
        },
      },
    });

    if (!org || !org.plan) return false;

    // Check if plan has the feature key and value is not "false"
    const feature = org.plan.features.find((f) => f.key === featureKey);
    if (!feature) return false;
    
    return feature.value !== 'false';
  }

  // =====================================================
  // Payment Management (Manual/Bank Transfer)
  // =====================================================

  /**
   * Initiate a manual payment request
   */
  async initiateManualPayment(
    organizationId: number, 
    planId: number, 
    cycle: 'MONTHLY' | 'YEARLY', 
    transactionReference: string,
    proofUrl?: string
  ) {
    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw AppError.notFound('Plan not found');

    const amount = cycle === 'MONTHLY' ? plan.priceMonthly : plan.priceYearly;
    
    // Calculate end date based on cycle
    const now = new Date();
    const startDate = now;
    const endDate = new Date(now);
    if (cycle === 'MONTHLY') endDate.setMonth(endDate.getMonth() + 1);
    else endDate.setFullYear(endDate.getFullYear() + 1);

    return prisma.paymentLog.create({
      data: {
        organizationId,
        planId,
        amount,
        currency: 'BDT', // Defaulting to BDT as per schema default
        billingCycle: cycle,
        status: 'PENDING',
        paymentMethod: 'MANUAL',
        transactionReference,
        proofUrl,
        startDate,
        endDate
      }
    });
  }

  /**
   * Get all payments with optional filtering
   */
  async getAllPayments(filter?: { status?: 'PENDING' | 'PAID' | 'REJECTED' | 'CANCELLED' }) {
    const where: any = {};
    if (filter?.status) {
      where.status = filter.status;
    }

    return prisma.paymentLog.findMany({
      where,
      include: {
        organization: { select: { id: true, name: true, slug: true, email: true } },
        plan: { select: { id: true, name: true } },
        approver: { select: { id: true, name: true, email: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
  }
  
  /**
   * Get payment history for an organization
   */
  async getOrganizationPayments(organizationId: number) {
      return prisma.paymentLog.findMany({
          where: { organizationId },
          include: {
              plan: { select: { name: true } }
          },
          orderBy: { createdAt: 'desc' }
      });
  }

  /**
   * Approve a pending payment
   */
  async approvePayment(paymentId: number, approvedByUserId: number) {
    const payment = await prisma.paymentLog.findUnique({ where: { id: paymentId } });
    if (!payment) throw AppError.notFound('Payment not found');
    if (payment.status !== 'PENDING') throw AppError.badRequest('Payment is not pending');

    // Transaction to update payment status AND organization plan
    return prisma.$transaction(async (tx) => {
      // 1. Update Payment Log
      const updatedPayment = await tx.paymentLog.update({
        where: { id: paymentId },
        data: {
          status: 'PAID',
          approvedBy: approvedByUserId,
          updatedAt: new Date(),
        }
      });

      // 2. Update Organization Plan
      await tx.organization.update({
        where: { id: payment.organizationId },
        data: {
          planId: payment.planId,
          planExpiresAt: payment.endDate,
          isActive: true, // Reactivate if suspended?
          isSuspended: false
        }
      });

      return updatedPayment;
    });
  }

  /**
   * Reject a pending payment
   */
  async rejectPayment(paymentId: number, reason: string, rejectedByUserId: number) {
    const payment = await prisma.paymentLog.findUnique({ where: { id: paymentId } });
    if (!payment) throw AppError.notFound('Payment not found');
    if (payment.status !== 'PENDING') throw AppError.badRequest('Payment is not pending');

    return prisma.paymentLog.update({
      where: { id: paymentId },
      data: {
        status: 'REJECTED',
        rejectionReason: reason,
        approvedBy: rejectedByUserId, // Tracking who rejected it
        updatedAt: new Date()
      }
    });
  }

  /**
   * Admin: Manually assign a plan to an organization (creates a PAID log automatically)
   */
  async manualPlanAssignment(
    organizationId: number, 
    planId: number, 
    cycle: 'MONTHLY' | 'YEARLY', 
    adminUserId: number
  ) {
    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw AppError.notFound('Plan not found');

    const amount = cycle === 'MONTHLY' ? plan.priceMonthly : plan.priceYearly;
    
    const now = new Date();
    const startDate = now;
    const endDate = new Date(now);
    if (cycle === 'MONTHLY') endDate.setMonth(endDate.getMonth() + 1);
    else endDate.setFullYear(endDate.getFullYear() + 1);

    return prisma.$transaction(async (tx) => {
      // 1. Create Paid Log
      const log = await tx.paymentLog.create({
        data: {
          organizationId,
          planId,
          amount,
          currency: 'BDT',
          billingCycle: cycle,
          status: 'PAID',
          paymentMethod: 'MANUAL', // Or SYSTEM_ASSIGNMENT? Manual is fine for now
          transactionReference: 'Admin Assignment',
          startDate,
          endDate,
          approvedBy: adminUserId
        }
      });

      // 2. Update Organization
      await tx.organization.update({
        where: { id: organizationId },
        data: {
          planId,
          planExpiresAt: endDate,
          isSuspended: false
        }
      });

      return log;
    });
  }

  /**
   * Get payment by ID
   */
  async getPaymentById(id: number) {
    const payment = await prisma.paymentLog.findUnique({
      where: { id },
      include: {
        organization: true,
        plan: true
      }
    });

    if (!payment) throw AppError.notFound("Payment not found");
    return payment;
  }
}

export const subscriptionService = new SubscriptionService();
