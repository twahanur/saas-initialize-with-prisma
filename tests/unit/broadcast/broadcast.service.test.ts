import { BroadcastService } from '../../../src/modules/broadcast/broadcast.service';
import prisma from '../../../src/config/database';

jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: {
    broadcast: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    broadcastRead: {
      upsert: jest.fn(),
    }
  }
}));

// Helper to access mocked prisma as any
const mockPrisma = prisma as any;

describe('BroadcastService', () => {
  let service: BroadcastService;

  beforeEach(() => {
    service = new BroadcastService();
    jest.clearAllMocks();
  });

  describe('createBroadcast', () => {
    it('should create a broadcast', async () => {
      const mockBroadcast = { id: 1, title: 'Alert' };
      mockPrisma.broadcast.create.mockResolvedValue(mockBroadcast);

      const result = await service.createBroadcast({
        title: 'Alert',
        message: 'System Down',
        type: 'WARNING',
        createdBy: 1
      });

      expect(mockPrisma.broadcast.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: 'Alert',
          type: 'WARNING',
          isActive: true
        })
      });
      expect(result).toEqual(mockBroadcast);
    });
  });

  describe('getActiveBroadcasts', () => {
    it('should return active broadcasts with read status', async () => {
      const mockBroadcasts = [
        { id: 1, title: 'Alert', reads: [] }, // Unread
        { id: 2, title: 'Info', reads: [{ readAt: new Date() }] } // Read
      ];
      mockPrisma.broadcast.findMany.mockResolvedValue(mockBroadcasts);

      const result = await service.getActiveBroadcasts(100);

      expect(mockPrisma.broadcast.findMany).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({ isActive: true }),
        include: expect.objectContaining({ reads: { where: { userId: 100 }, select: { readAt: true } } })
      }));

      // Verify mapping logic
      expect(result).toHaveLength(2);
      expect(result[0].isRead).toBe(false);
      expect(result[1].isRead).toBe(true);
    });
  });

  describe('markAsRead', () => {
    it('should upsert broadcast read record', async () => {
      mockPrisma.broadcast.findUnique.mockResolvedValue({ id: 1 });
      
      await service.markAsRead(1, 100);

      expect(mockPrisma.broadcastRead.upsert).toHaveBeenCalledWith({
        where: { broadcastId_userId: { broadcastId: 1, userId: 100 } },
        create: expect.objectContaining({ broadcastId: 1, userId: 100 }),
        update: expect.any(Object)
      });
    });

    it('should throw if broadcast not found', async () => {
      mockPrisma.broadcast.findUnique.mockResolvedValue(null);

      await expect(service.markAsRead(999, 1))
        .rejects.toThrow("Broadcast not found");
    });
  });
});
