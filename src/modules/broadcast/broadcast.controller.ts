import { Request, Response, NextFunction } from 'express';
import { broadcastService } from './broadcast.service';
import { BroadcastType } from '../../../node_modules/@prisma/client/landlord';
import { AppError } from '../../errors/AppError';

export class BroadcastController {
  
  /**
   * Create Broadcast (Super Admin Only)
   */
  async createBroadcast(req: Request, res: Response, next: NextFunction) {
    try {
      const { title, message, type, expiresAt } = req.body;
      const userId = (req.user as any).id;
      const isSuperAdmin = (req.user as any).isSuperAdmin;

      if (!isSuperAdmin) {
        throw AppError.forbidden("Only Super Admins can create broadcasts");
      }

      const broadcast = await broadcastService.createBroadcast({
        title,
        message,
        type: type as BroadcastType || 'INFO',
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        createdBy: userId
      });

      res.status(201).json({ 
        success: true, 
        message: "Broadcast created successfully", 
        data: broadcast 
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * List Active Broadcasts (Any Authenticated User)
   */
  async getBroadcasts(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req.user as any).id;
      // Note: Tenant Admins map to a Global User ID in Landlord DB for auth
      // If the architecture strictly separates databases, we assume 'req.user.id' 
      // corresponds to the User model in Landlord DB (for Token auth).
      
      const broadcasts = await broadcastService.getActiveBroadcasts(userId);
      res.json({ success: true, data: broadcasts });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Mark Broadcast as Read
   */
  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const broadcastId = Number(req.params.id);
      const userId = (req.user as any).id;

      await broadcastService.markAsRead(broadcastId, userId);
      res.json({ success: true, message: "Marked as read" });
    } catch (error) {
      next(error);
    }
  }
}

export const broadcastController = new BroadcastController();
