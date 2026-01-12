
import { OrganizationService } from '../../../src/modules/organization/organization.service';
import prisma from '../../../src/config/database';
import { AppError } from '../../../src/errors/AppError';

// Mock Prisma
jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: {
    organization: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    subscriptionPlan: {
      findUnique: jest.fn(),
    },
    // Add other needed models
  },
}));

describe('OrganizationService', () => {
  let organizationService: OrganizationService;

  beforeEach(() => {
    organizationService = new OrganizationService();
    jest.clearAllMocks();
  });

  describe('getOrganization', () => {
    it('should return organization details without sensitive info', async () => {
      const mockOrg = {
        id: 1,
        name: 'Test Org',
        apiKey: 'secret',
        apiKeyHash: 'hash',
        plan: { name: 'Free' }
      };
      (prisma.organization.findUnique as jest.Mock).mockResolvedValue(mockOrg);

      const result = await organizationService.getOrganization(1);

      expect(result).toHaveProperty('name', 'Test Org');
      expect(result).not.toHaveProperty('apiKey');
      expect(result).not.toHaveProperty('apiKeyHash');
    });

    it('should throw Not Found error if org does not exist', async () => {
      (prisma.organization.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(organizationService.getOrganization(999)).rejects.toThrow(AppError);
    });
  });

  describe('updateOrganization', () => {
    it('should update organization details', async () => {
      const mockOrg = { id: 1, name: 'Old Name' };
      const updatedMockOrg = { ...mockOrg, name: 'New Name' };
      
      (prisma.organization.update as jest.Mock).mockResolvedValue(updatedMockOrg);

      const result = await organizationService.updateOrganization(1, { name: 'New Name' });

      expect(prisma.organization.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'New Name' },
      });
      expect(result.name).toBe('New Name');
    });
  });

  describe('listOrganizations', () => {
      it('should return paginated organizations with search', async () => {
          const mockOrgs = [{ id: 1, name: 'Alpha' }, { id: 2, name: 'Beta' }];
          (prisma.organization.findMany as jest.Mock).mockResolvedValue(mockOrgs);
          (prisma.organization.count as jest.Mock).mockResolvedValue(2);

          const result = await organizationService.listOrganizations(1, 10, 'Al');

          expect(prisma.organization.findMany).toHaveBeenCalledWith(expect.objectContaining({
              take: 10,
              skip: 0,
              where: expect.objectContaining({
                  OR: expect.arrayContaining([
                      { name: { contains: 'Al', mode: 'insensitive' } }
                  ])
              })
          }));
          expect(result.data.length).toBe(2);
          expect(result.pagination.total).toBe(2);
      });
  });

  describe('suspendOrganization', () => {
      it('should suspend organization with reason', async () => {
          const mockOrg = { id: 1, isSuspended: false };
          const suspendedOrg = { id: 1, isSuspended: true, suspendedReason: 'Non-payment' };
          
          (prisma.organization.update as jest.Mock).mockResolvedValue(suspendedOrg);

          const result = await organizationService.suspendOrganization(1, 'Non-payment');

          expect(prisma.organization.update).toHaveBeenCalledWith({
              where: { id: 1 },
              data: expect.objectContaining({
                  isSuspended: true,
                  suspendedReason: 'Non-payment'
              })
          });
          expect(result.isSuspended).toBe(true);
      });
  });

  describe('updatePlan', () => {
      it('should update plan and limits', async () => {
          const mockPlan = { id: 2, slug: 'professional', maxUsers: 50, maxCustomers: 50000 };
          (prisma.subscriptionPlan.findUnique as jest.Mock).mockResolvedValue(mockPlan);
          
          const mockOrg = { id: 1, planId: 1 };
          const updatedOrg = { ...mockOrg, planId: 2, maxUsers: 50 };
          
          (prisma.organization.update as jest.Mock).mockResolvedValue(updatedOrg);

          const result = await organizationService.updatePlan(1, 'PROFESSIONAL');

          expect(prisma.organization.update).toHaveBeenCalledWith({
              where: { id: 1 },
              data: expect.objectContaining({
                  planId: 2,
                  maxUsers: 50
              }),
              include: { plan: true }
          });
      });
  });
});
