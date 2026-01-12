import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';
import { BroadcastType } from '../../../node_modules/@prisma/client/landlord';

export class BroadcastService {
  /**
   * Create a new Broadcast (Super Admin only)
   */
  async createBroadcast(data: {
    title: string;
    message: string;
    type: BroadcastType;
    expiresAt?: Date;
    createdBy: number;
  }) {
    return prisma.broadcast.create({
      data: {
        title: data.title,
        message: data.message,
        type: data.type,
        expiresAt: data.expiresAt,
        createdBy: data.createdBy,
        isActive: true
      }
    });
  }

  /**
   * Get Active Broadcasts for a User
   * - Returns all active broadcasts
   * - Includes read status for the specific user
   */
  async getActiveBroadcasts(userId: number) {
    const now = new Date();

    const broadcasts = await prisma.broadcast.findMany({
      where: {
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } }
        ]
      },
      orderBy: { createdAt: 'desc' },
      include: {
        reads: {
          where: { userId },
          select: { readAt: true }
        }
      }
    });

    // Map to a cleaner structure for the frontend
    return broadcasts.map(b => ({
      ...b,
      isRead: b.reads.length > 0,
      readAt: b.reads[0]?.readAt || null,
      reads: undefined // Remove the raw relation
    }));
  }

  /**
   * Mark a Broadcast as Read
   */
  async markAsRead(broadcastId: number, userId: number) {
    const broadcast = await prisma.broadcast.findUnique({
      where: { id: broadcastId }
    });

    if (!broadcast) {
      throw AppError.notFound("Broadcast not found");
    }

    // Use upsert to handle potential race conditions or re-reads safely
    return prisma.broadcastRead.upsert({
      where: {
        broadcastId_userId: {
          broadcastId,
          userId
        }
      },
      create: {
        broadcastId,
        userId,
        readAt: new Date()
      },
      update: {
        readAt: new Date() // Update read timestamp if already read
      }
    });
  }
}

export const broadcastService = new BroadcastService();
