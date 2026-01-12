import { Request, Response } from "express";
import notificationService from "./notification.service";
import wsService from "../../services/websocket.service";
import { NotificationType } from "../../../node_modules/@prisma/client/tenant";

class NotificationController {
  /**
   * Get user's notifications
   * GET /api/v1/notifications
   */
  async getNotifications(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const {
        unreadOnly = "false",
        limit = "50",
        offset = "0",
        type,
      } = req.query;

      const result = await notificationService.getUserNotifications((req as any).tenantPrisma, userId, {
        unreadOnly: unreadOnly === "true",
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        type: type as NotificationType,
      });

      return res.status(200).json({
        success: true,
        data: result,
        message: "Notifications retrieved successfully",
      });
    } catch (error: any) {
      console.error("Error getting notifications:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to retrieve notifications",
        error: error.message,
      });
    }
  }

  /**
   * Get unread count
   * GET /api/v1/notifications/unread-count
   */
  async getUnreadCount(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const result = await notificationService.getUserNotifications((req as any).tenantPrisma, userId, {
        unreadOnly: true,
        limit: 1,
      });

      return res.status(200).json({
        success: true,
        data: { unreadCount: result.unreadCount },
        message: "Unread count retrieved successfully",
      });
    } catch (error: any) {
      console.error("Error getting unread count:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to retrieve unread count",
        error: error.message,
      });
    }
  }

  /**
   * Mark notification as read
   * PUT /api/v1/notifications/:id/read
   */
  async markAsRead(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const notificationId = parseInt(req.params.id);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const notification = await notificationService.markAsRead(
        (req as any).tenantPrisma,
        notificationId,
        userId,
      );

      return res.status(200).json({
        success: true,
        data: notification,
        message: "Notification marked as read",
      });
    } catch (error: any) {
      console.error("Error marking notification as read:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to mark notification as read",
        error: error.message,
      });
    }
  }

  /**
   * Mark all notifications as read
   * PUT /api/v1/notifications/read-all
   */
  async markAllAsRead(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const result = await notificationService.markAllAsRead((req as any).tenantPrisma, userId);

      return res.status(200).json({
        success: true,
        data: result,
        message: "All notifications marked as read",
      });
    } catch (error: any) {
      console.error("Error marking all as read:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to mark all as read",
        error: error.message,
      });
    }
  }

  /**
   * Delete notification
   * DELETE /api/v1/notifications/:id
   */
  async deleteNotification(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const notificationId = parseInt(req.params.id);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      await notificationService.deleteNotification((req as any).tenantPrisma, notificationId, userId);

      return res.status(200).json({
        success: true,
        message: "Notification deleted successfully",
      });
    } catch (error: any) {
      console.error("Error deleting notification:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete notification",
        error: error.message,
      });
    }
  }

  /**
   * Delete all read notifications
   * DELETE /api/v1/notifications/read
   */
  async deleteAllRead(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const result = await notificationService.deleteAllRead((req as any).tenantPrisma, userId);

      return res.status(200).json({
        success: true,
        data: result,
        message: "All read notifications deleted",
      });
    } catch (error: any) {
      console.error("Error deleting read notifications:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to delete read notifications",
        error: error.message,
      });
    }
  }

  /**
   * Subscribe to push notifications
   * POST /api/v1/notifications/push/subscribe
   */
  async subscribeToPush(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const { subscription } = req.body;
      if (!subscription || !subscription.endpoint || !subscription.keys) {
        return res.status(400).json({
          success: false,
          message: "Invalid subscription data",
        });
      }

      const userAgent = req.headers["user-agent"];
      const result = await notificationService.subscribeToPush(
        (req as any).tenantPrisma,
        userId,
        subscription,
        userAgent,
      );

      return res.status(200).json({
        success: true,
        data: result,
        message: "Subscribed to push notifications",
      });
    } catch (error: any) {
      console.error("Error subscribing to push:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to subscribe to push notifications",
        error: error.message,
      });
    }
  }

  /**
   * Unsubscribe from push notifications
   * POST /api/v1/notifications/push/unsubscribe
   */
  async unsubscribeFromPush(req: Request, res: Response) {
    try {
      const { endpoint } = req.body;
      if (!endpoint) {
        return res.status(400).json({
          success: false,
          message: "Endpoint is required",
        });
      }

      await notificationService.unsubscribeFromPush((req as any).tenantPrisma, endpoint);

      return res.status(200).json({
        success: true,
        message: "Unsubscribed from push notifications",
      });
    } catch (error: any) {
      console.error("Error unsubscribing from push:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to unsubscribe from push notifications",
        error: error.message,
      });
    }
  }

  /**
   * Get VAPID public key
   * GET /api/v1/notifications/push/vapid-key
   */
  async getVapidPublicKey(req: Request, res: Response) {
    try {
      const publicKey = process.env.VAPID_PUBLIC_KEY;
      if (!publicKey) {
        return res.status(500).json({
          success: false,
          message: "Push notifications not configured",
        });
      }

      return res.status(200).json({
        success: true,
        data: { publicKey },
        message: "VAPID public key retrieved",
      });
    } catch (error: any) {
      console.error("Error getting VAPID key:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to retrieve VAPID key",
        error: error.message,
      });
    }
  }

  /**
   * Get user's push subscriptions (admin)
   * GET /api/v1/notifications/push/subscriptions
   */
  async getUserSubscriptions(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
      }

      const subscriptions =
        await notificationService.getUserSubscriptions((req as any).tenantPrisma, userId);

      return res.status(200).json({
        success: true,
        data: subscriptions,
        message: "Subscriptions retrieved successfully",
      });
    } catch (error: any) {
      console.error("Error getting subscriptions:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to retrieve subscriptions",
        error: error.message,
      });
    }
  }

  /**
   * Create a test notification (useful for Postman)
   * POST /api/v1/notifications/create-test
   */
  async createTestNotification(req: Request, res: Response) {
    try {
      // allow admins or callers to specify target userId in body for testing
      const {
        userId,
        title = "Test Notification",
        message = "This is a test notification",
        type = "CUSTOM",
        priority = "NORMAL",
        data = {},
        actionUrl,
        actionLabel,
      } = req.body;

      if (!userId) {
        return res
          .status(400)
          .json({ success: false, message: "userId is required" });
      }

      const payload = {
        userId: Number(userId),
        type,
        priority,
        title,
        message,
        data,
        actionUrl,
        actionLabel,
      } as any;

      const notification =
        await notificationService.createNotification((req as any).tenantPrisma, payload);

      // Send via WebSocket if user is online
      try {
        if (
          wsService &&
          typeof wsService.sendNotificationToUser === "function"
        ) {
          await wsService.sendNotificationToUser(
            notification.userId,
            (req as any).tenantSlug,
            notification,
          );
        }
      } catch (wsErr) {
        console.warn("Failed to send ws notification (test):", wsErr);
      }

      return res
        .status(201)
        .json({
          success: true,
          data: notification,
          message: "Notification created",
        });
    } catch (error: any) {
      console.error("Error creating test notification:", error);
      return res
        .status(500)
        .json({
          success: false,
          message: "Failed to create notification",
          error: error.message,
        });
    }
  }
}

export default new NotificationController();
