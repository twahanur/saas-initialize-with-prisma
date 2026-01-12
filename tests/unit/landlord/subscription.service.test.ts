
import { SubscriptionService } from '../../../src/modules/organization/subscription.service';
import prisma from '../../../src/config/database';
import { AppError } from '../../../src/errors/AppError';

// Mock Prisma
jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: {
    subscriptionPlan: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    coupon: {
      findUnique: jest.fn(),
    },
    organization: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    paymentLog: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(prisma)),
  },
}));

describe('SubscriptionService', () => {
  let subscriptionService: SubscriptionService;

  beforeEach(() => {
    subscriptionService = new SubscriptionService();
    jest.clearAllMocks();
  });

  describe('listPlans', () => {
    it('should return all active public subscription plans', async () => {
      const mockPlans = [
        { id: 1, name: 'Free', slug: 'free', isActive: true, isPublic: true },
        { id: 2, name: 'Pro', slug: 'pro', isActive: true, isPublic: true },
      ];
      (prisma.subscriptionPlan.findMany as jest.Mock).mockResolvedValue(mockPlans);

      const result = await subscriptionService.listPlans();

      expect(prisma.subscriptionPlan.findMany).toHaveBeenCalledWith({
        where: { isActive: true, isPublic: true },
        include: { features: true },
      });
      expect(result).toEqual(mockPlans);
    });
  });

  describe('calculateFinalPrice', () => {
    it('should calculate price correctly without coupon', async () => {
      const mockPlan = { id: 1, priceMonthly: 100, priceYearly: 1000 };
      (prisma.subscriptionPlan.findUnique as jest.Mock).mockResolvedValue(mockPlan);

      const result = await subscriptionService.calculateFinalPrice(1, 'MONTHLY');

      expect(result).toEqual({
        basePrice: 100,
        discount: 0,
        finalPrice: 100,
        cycle: 'MONTHLY',
      });
    });

    it('should calculate price correctly with percentage coupon', async () => {
      const mockPlan = { id: 1, priceMonthly: 100 };
      const mockCoupon = { 
          code: 'SAVE10', 
          isActive: true, 
          discountType: 'PERCENTAGE', 
          discountValue: 10,
          expiresAt: null,
          maxUses: null,
          usedCount: 0 
      };

      (prisma.subscriptionPlan.findUnique as jest.Mock).mockResolvedValue(mockPlan);
      (prisma.coupon.findUnique as jest.Mock).mockResolvedValue(mockCoupon);

      const result = await subscriptionService.calculateFinalPrice(1, 'MONTHLY', 'SAVE10');

      expect(result.finalPrice).toBe(90); // 100 - 10%
      expect(result.discount).toBe(10);
    });

    it('should throw error for invalid coupon', async () => {
      const mockPlan = { id: 1, priceMonthly: 100 };
      (prisma.subscriptionPlan.findUnique as jest.Mock).mockResolvedValue(mockPlan);
      (prisma.coupon.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(subscriptionService.calculateFinalPrice(1, 'MONTHLY', 'INVALID'))
        .rejects.toThrow(AppError);
    });
  });

  describe('checkFeatureAccess', () => {
      it('should return true if feature is enabled', async () => {
          const mockOrg = {
              id: 1,
              plan: {
                  features: [{ key: 'featureA', value: 'true' }]
              }
          };
          (prisma.organization.findUnique as jest.Mock).mockResolvedValue(mockOrg);

          const result = await subscriptionService.checkFeatureAccess(1, 'featureA');
          expect(result).toBe(true);
      });

      it('should return false if feature is disabled (value "false")', async () => {
        const mockOrg = {
            id: 1,
            plan: {
                features: [{ key: 'featureA', value: 'false' }]
            }
        };
        (prisma.organization.findUnique as jest.Mock).mockResolvedValue(mockOrg);

        const result = await subscriptionService.checkFeatureAccess(1, 'featureA');
        expect(result).toBe(false);
    });

    it('should return false if feature is missing', async () => {
        const mockOrg = {
            id: 1,
            plan: {
                features: []
            }
        };
        (prisma.organization.findUnique as jest.Mock).mockResolvedValue(mockOrg);

        const result = await subscriptionService.checkFeatureAccess(1, 'featureB');
        expect(result).toBe(false);
    });
  });

  describe('initiateManualPayment', () => {
      it('should create a pending payment log', async () => {
          const mockPlan = { id: 1, priceMonthly: 100 };
          (prisma.subscriptionPlan.findUnique as jest.Mock).mockResolvedValue(mockPlan);
          (prisma.paymentLog.create as jest.Mock).mockResolvedValue({ id: 101, status: 'PENDING' });

          const result = await subscriptionService.initiateManualPayment(1, 1, 'MONTHLY', 'TX123');
          
          expect(prisma.paymentLog.create).toHaveBeenCalledWith(expect.objectContaining({
              data: expect.objectContaining({
                  organizationId: 1,
                  planId: 1,
                  amount: 100,
                  status: 'PENDING',
                  transactionReference: 'TX123'
              })
          }));
      });
  });

  describe('approvePayment', () => {
      it('should approve payment and update organization plan', async () => {
          const mockPayment = { 
              id: 101, 
              status: 'PENDING', 
              organizationId: 1, 
              planId: 2, 
              endDate: new Date() 
          };
          
          (prisma.paymentLog.findUnique as jest.Mock).mockResolvedValue(mockPayment);
          
          // Only mocking the transaction callback behavior
          const txMock = {
              paymentLog: { update: jest.fn().mockResolvedValue({ ...mockPayment, status: 'PAID' }) },
              organization: { update: jest.fn() }
          };
          (prisma.$transaction as jest.Mock).mockImplementation((cb) => cb(txMock));

          await subscriptionService.approvePayment(101, 999);

          expect(txMock.paymentLog.update).toHaveBeenCalledWith({
              where: { id: 101 },
              data: expect.objectContaining({ status: 'PAID', approvedBy: 999 })
          });
          expect(txMock.organization.update).toHaveBeenCalledWith({
              where: { id: 1 },
              data: expect.objectContaining({ planId: 2, isActive: true })
          });
      });
  });

  describe('rejectPayment', () => {
      it('should reject pending payment and update status to REJECTED', async () => {
          const mockPayment = { id: 101, status: 'PENDING' };
          (prisma.paymentLog.findUnique as jest.Mock).mockResolvedValue(mockPayment);
          (prisma.paymentLog.update as jest.Mock).mockResolvedValue({ ...mockPayment, status: 'REJECTED' });

          await subscriptionService.rejectPayment(101, 'Invalid Proof', 999);

          expect(prisma.paymentLog.update).toHaveBeenCalledWith({
              where: { id: 101 },
              data: expect.objectContaining({
                  status: 'REJECTED',
                  rejectionReason: 'Invalid Proof',
                  approvedBy: 999 // Note: schema reuses this field
              })
          });
      });

      it('should throw error if payment not found', async () => {
          (prisma.paymentLog.findUnique as jest.Mock).mockResolvedValue(null);

          await expect(subscriptionService.rejectPayment(999, 'Reason', 1))
              .rejects.toThrow(AppError);
      });

      it('should throw error if payment is not PENDING', async () => {
          (prisma.paymentLog.findUnique as jest.Mock).mockResolvedValue({ id: 101, status: 'PAID' });

          await expect(subscriptionService.rejectPayment(101, 'Reason', 1))
              .rejects.toThrow(AppError);
      });
  });
});
