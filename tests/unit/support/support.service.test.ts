import { SupportService } from '../../../src/modules/support/support.service';
import prisma from '../../../src/config/database';

// Mock the entire prisma module with any cast to avoid type errors for dynamic properties
jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: {
    supportTicket: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    supportMessage: {
      create: jest.fn(),
    }
  }
}));

// Helper to access mocked prisma as any
const mockPrisma = prisma as any;

describe('SupportService', () => {
  let service: SupportService;

  beforeEach(() => {
    service = new SupportService();
    jest.clearAllMocks();
  });

  describe('createTicket', () => {
    it('should create a ticket with initial message', async () => {
      const mockTicket = { id: 1, subject: 'Help' };
      (mockPrisma.supportTicket.create as jest.Mock).mockResolvedValue(mockTicket);

      const result = await service.createTicket({
        userId: 1,
        organizationId: 10,
        subject: 'Help',
        category: 'TECHNICAL',
        priority: 'HIGH',
        initialMessage: 'Issue description'
      });

      expect(mockPrisma.supportTicket.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          subject: 'Help',
          createdById: 1,
          messages: {
            create: expect.objectContaining({ message: 'Issue description' })
          }
        }),
        include: expect.any(Object)
      });
      expect(result).toEqual(mockTicket);
    });
  });

  describe('getTickets', () => {
    it('should filter tickets for tenant users', async () => {
      await service.getTickets(1, 'USER', 10, {});

      expect(mockPrisma.supportTicket.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({ organizationId: 10 }),
        orderBy: { updatedAt: 'desc' },
        include: expect.any(Object)
      });
    });

    it('should allow admins to filter by organization', async () => {
      await service.getTickets(99, 'SUPER_ADMIN', null, { orgId: 5 });

      expect(mockPrisma.supportTicket.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({ organizationId: 5 }),
        orderBy: { updatedAt: 'desc' },
        include: expect.any(Object)
      });
    });
  });

  describe('addMessage', () => {
    it('should add message and update ticket timestamp', async () => {
      (mockPrisma.supportTicket.findUnique as jest.Mock).mockResolvedValue({ id: 1, status: 'OPEN' });

      await service.addMessage(1, 1, 'Reply message');

      expect(mockPrisma.supportMessage.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          ticketId: 1,
          message: 'Reply message'
        })
      });

      expect(mockPrisma.supportTicket.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({ updatedAt: expect.any(Date) })
      });
    });
  });
});
