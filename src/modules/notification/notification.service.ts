import { PrismaClient, NotificationType, NotificationPriority } from "../../../node_modules/@prisma/client/tenant";
import webpush from "web-push";

// Web Push configuration
// Generate VAPID keys: npx web-push generate-vapid-keys
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || "";
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "";
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || "mailto:admin@optilux.com";

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

export interface CreateNotificationData {
  userId: number;
  type: NotificationType;
  priority?: NotificationPriority;
  title: string;
  message: string;
  data?: any;
  actionUrl?: string;
  actionLabel?: string;
  expiresAt?: Date;
}

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

class NotificationService {
  /**
   * Create a new notification
   */
  async createNotification(prisma: PrismaClient, data: CreateNotificationData) {
    try {
      const notification = await prisma.notification.create({
        data: {
          organizationId: 1, // Default organization
          userId: data.userId,
          type: data.type,
          priority: data.priority,
          title: data.title,
          message: data.message,
          data: data.data,
          actionUrl: data.actionUrl,
          actionLabel: data.actionLabel,
          expiresAt: data.expiresAt,
          organizationId: 0, // Placeholder
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Send push notification if user has subscriptions
      await this.sendPushToUser(prisma, data.userId, {
        title: data.title,
        message: data.message,
        data: {
          notificationId: notification.id,
          type: data.type,
          actionUrl: data.actionUrl,
          ...data.data,
        },
      });

      return notification;
    } catch (error) {
      console.error("Error creating notification:", error);
      throw error;
    }
  }

  /**
   * Create multiple notifications (bulk)
   */
  async createBulkNotifications(prisma: PrismaClient, notifications: CreateNotificationData[]) {
    try {
      const created = await Promise.all(
        notifications.map((data) => this.createNotification(prisma, data)),
      );
      return created;
    } catch (error) {
      console.error("Error creating bulk notifications:", error);
      throw error;
    }
  }

  /**
   * Get notifications for a user
   */
  async getUserNotifications(
    prisma: PrismaClient,
    userId: number,
    options?: {
      unreadOnly?: boolean;
      limit?: number;
      offset?: number;
      type?: NotificationType;
    },
  ) {
    const where: any = { userId };

    if (options?.unreadOnly) {
      where.isRead = false;
    }

    if (options?.type) {
      where.type = options.type;
    }

    // Don't show expired notifications
    where.OR = [{ expiresAt: null }, { expiresAt: { gt: new Date() } }];

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
        take: options?.limit || 50,
        skip: options?.offset || 0,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return {
      notifications,
      total,
      unreadCount,
      limit: options?.limit || 50,
      offset: options?.offset || 0,
    };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(prisma: PrismaClient, notificationId: number, userId: number) {
    try {
      const notification = await prisma.notification.update({
        where: {
          id: notificationId,
          userId, // Ensure user owns the notification
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });
      return notification;
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(prisma: PrismaClient, userId: number) {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          userId,
          isRead: false,
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });
      return result;
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  }

  /**
   * Delete a notification
   */
  async deleteNotification(prisma: PrismaClient, notificationId: number, userId: number) {
    try {
      await prisma.notification.delete({
        where: {
          id: notificationId,
          userId, // Ensure user owns the notification
        },
      });
      return { success: true };
    } catch (error) {
      console.error("Error deleting notification:", error);
      throw error;
    }
  }

  /**
   * Delete all read notifications for a user
   */
  async deleteAllRead(prisma: PrismaClient, userId: number) {
    try {
      const result = await prisma.notification.deleteMany({
        where: {
          userId,
          isRead: true,
        },
      });
      return result;
    } catch (error) {
      console.error("Error deleting read notifications:", error);
      throw error;
    }
  }

  /**
   * Clean up expired notifications
   */
  async cleanupExpired(prisma: PrismaClient) {
    try {
      const result = await prisma.notification.deleteMany({
        where: {
          expiresAt: {
            lte: new Date(),
          },
        },
      });
      console.log(`Cleaned up ${result.count} expired notifications`);
      return result;
    } catch (error) {
      console.error("Error cleaning up expired notifications:", error);
      throw error;
    }
  }

  /**
   * Subscribe user to push notifications
   */
  async subscribeToPush(
    prisma: PrismaClient,
    userId: number,
    subscription: PushSubscriptionData,
    userAgent?: string,
  ) {
    try {
      // Check if subscription already exists
      const existing = await prisma.pushSubscription.findUnique({
        where: { endpoint: subscription.endpoint },
      });

      if (existing) {
        // Update if it exists
        return await prisma.pushSubscription.update({
          where: { endpoint: subscription.endpoint },
          data: {
            userId,
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
            userAgent,
            isActive: true,
            lastUsed: new Date(),
          },
        });
      }

      // Create new subscription
      return await prisma.pushSubscription.create({
        data: {
          userId,
          organizationId: 1, // TODO: Get from context
          endpoint: subscription.endpoint,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
          userAgent,
          organizationId: 0, // Placeholder
        },
      });
    } catch (error) {
      console.error("Error subscribing to push:", error);
      throw error;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribeFromPush(prisma: PrismaClient, endpoint: string) {
    try {
      await prisma.pushSubscription.delete({
        where: { endpoint },
      });
      return { success: true };
    } catch (error) {
      console.error("Error unsubscribing from push:", error);
      throw error;
    }
  }

  /**
   * Send push notification to a user
   */
  async sendPushToUser(
    prisma: PrismaClient,
    userId: number,
    payload: {
      title: string;
      message: string;
      data?: any;
    },
  ) {
    try {
      if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
        console.warn("VAPID keys not configured. Skipping push notification.");
        return;
      }

      // Get all active subscriptions for the user
      const subscriptions = await prisma.pushSubscription.findMany({
        where: {
          userId,
          isActive: true,
        },
      });

      if (subscriptions.length === 0) {
        return;
      }

      const pushPayload = JSON.stringify({
        title: payload.title,
        body: payload.message,
        icon: "/icon-192x192.png", // Adjust to your icon path
        badge: "/badge-72x72.png", // Adjust to your badge path
        data: payload.data,
      });

      // Send push to all subscriptions
      const successfulSubIds: number[] = [];
      const failedSubIds: number[] = [];
      
      const results = await Promise.allSettled(
        subscriptions.map(async (sub) => {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: {
                  p256dh: sub.p256dh,
                  auth: sub.auth,
                },
              },
              pushPayload,
            );
            successfulSubIds.push(sub.id);
          } catch (error: any) {
            console.error(
              `Push notification failed for subscription ${sub.id}:`,
              error,
            );

            // If subscription is invalid (410 Gone or 404), mark for deactivation
            if (error.statusCode === 410 || error.statusCode === 404) {
              failedSubIds.push(sub.id);
            }
            throw error;
          }
        }),
      );

      // Defer batch updates to background (non-blocking)
      setImmediate(async () => {
        try {
          // Batch update successful subscriptions
          if (successfulSubIds.length > 0) {
            await prisma.pushSubscription.updateMany({
              where: { id: { in: successfulSubIds } },
              data: { lastUsed: new Date() },
            });
          }

          // Batch deactivate failed subscriptions
          if (failedSubIds.length > 0) {
            await prisma.pushSubscription.updateMany({
              where: { id: { in: failedSubIds } },
              data: { isActive: false },
            });
          }
        } catch (err) {
          console.error("Error updating push subscriptions in background:", err);
        }
      });

      const successCount = results.filter(
        (r) => r.status === "fulfilled",
      ).length;
      const failCount = results.filter((r) => r.status === "rejected").length;

      console.log(
        `Push notifications sent to user ${userId}: ${successCount} success, ${failCount} failed`,
      );

      return { successCount, failCount };
    } catch (error) {
      console.error("Error sending push notification:", error);
      // Don't throw - push notifications should not break the main flow
      return null;
    }
  }

  /**
   * Get user's push subscriptions
   */
  async getUserSubscriptions(prisma: PrismaClient, userId: number) {
    return await prisma.pushSubscription.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  // ==========================================
  // Notification Templates (Helper Methods)
  // ==========================================

  /**
   * Notify about new order
   */
  async notifyOrderPlaced(
    prisma: PrismaClient,
    orderId: number,
    customerId: number,
    agentId: number,
    teamLeaderId?: number,
  ) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: { name: true, customerId: true, customerType: true },
        },
      },
    });

    if (!order) return;

    const notifications: CreateNotificationData[] = [];

    // Notify agent
    notifications.push({
      userId: agentId,
      type: "ORDER_PLACED",
      priority: "NORMAL",
      title: "New Order Placed",
      message: `Order for ${order.customer?.name || "customer"} has been placed successfully.`,
      actionUrl: `/orders/${orderId}`,
      actionLabel: "View Order",
      data: { orderId, customerId },
    });

    // Notify team leader if exists
    if (teamLeaderId) {
      notifications.push({
        userId: teamLeaderId,
        type: "ORDER_PLACED",
        priority: "NORMAL",
        title: "New Order in Your Team",
        message: `Order placed by your team for ${order.customer?.name || "customer"}.`,
        actionUrl: `/orders/${orderId}`,
        actionLabel: "View Order",
        data: { orderId, customerId, agentId },
      });
    }

    // Notify admin for high-value orders
    if (order.totalAmount && Number(order.totalAmount) >= 50000) {
      const admins = await this.getAdminUserIds(prisma);
      admins.forEach((adminId) => {
        notifications.push({
          userId: adminId,
          type: "HIGH_VALUE_ORDER",
          priority: "HIGH",
          title: "High-Value Order Alert",
          message: `High-value order (৳${order.totalAmount}) placed by ${order.customer?.name || "customer"}.`,
          actionUrl: `/orders/${orderId}`,
          actionLabel: "View Order",
          data: { orderId, amount: order.totalAmount },
        });
      });
    }

    await this.createBulkNotifications(prisma, notifications);
  }

  /**
   * Notify when customers are assigned to agent
   */
  async notifyCustomersAssigned(
    prisma: PrismaClient,
    agentId: number,
    customerCount: number,
    assignedBy: number,
  ) {
    const assigner = await prisma.user.findUnique({
      where: { id: assignedBy },
      select: { name: true },
    });

    await this.createNotification(prisma, {
      userId: agentId,
      type: "CUSTOMER_ASSIGNED",
      priority: "NORMAL",
      title: "New Customers Assigned",
      message: `${customerCount} customer(s) have been assigned to you by ${assigner?.name || "Team Leader"}.`,
      actionUrl: "/customers/assigned",
      actionLabel: "View Customers",
      data: { customerCount, assignedBy },
    });
  }

  /**
   * Notify when agent is assigned to team leader
   */
  async notifyAgentAssigned(
    prisma: PrismaClient,
    agentId: number,
    teamLeaderId: number,
    assignedBy: number,
  ) {
    const [agent, leader, assigner] = await Promise.all([
      prisma.user.findUnique({
        where: { id: agentId },
        select: { name: true },
      }),
      prisma.user.findUnique({
        where: { id: teamLeaderId },
        select: { name: true },
      }),
      prisma.user.findUnique({
        where: { id: assignedBy },
        select: { name: true },
      }),
    ]);

    const notifications: CreateNotificationData[] = [];

    // Notify agent
    notifications.push({
      userId: agentId,
      type: "AGENT_ASSIGNED",
      priority: "NORMAL",
      title: "Assigned to Team",
      message: `You have been assigned to ${leader?.name || "Team Leader"}'s team.`,
      actionUrl: "/team",
      actionLabel: "View Team",
      data: { teamLeaderId },
    });

    // Notify team leader
    notifications.push({
      userId: teamLeaderId,
      type: "AGENT_ASSIGNED",
      priority: "NORMAL",
      title: "New Agent in Your Team",
      message: `${agent?.name || "Agent"} has been added to your team by ${assigner?.name || "Admin"}.`,
      actionUrl: "/team",
      actionLabel: "View Team",
      data: { agentId },
    });

    await this.createBulkNotifications(prisma, notifications);
  }

  /**
   * Notify when multiple agents are assigned to team leader
   */
  async notifyAgentsAssigned(
    prisma: PrismaClient,
    agentIds: number[],
    teamLeaderId: number,
    assignedBy: number,
  ) {
    if (!agentIds?.length) return;

    const [agents, leader, assigner] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: agentIds } },
        select: { id: true, name: true },
      }),
      prisma.user.findUnique({
        where: { id: teamLeaderId },
        select: { name: true },
      }),
      prisma.user.findUnique({
        where: { id: assignedBy },
        select: { name: true },
      }),
    ]);

    const notifications: CreateNotificationData[] = [];

    // Notify each agent
    for (const agent of agents) {
      notifications.push({
        userId: agent.id,
        type: "AGENT_ASSIGNED",
        priority: "NORMAL",
        title: "Assigned to Team",
        message: `You have been assigned to ${leader?.name || "Team Leader"}'s team.`,
        actionUrl: "/team",
        actionLabel: "View Team",
        data: { teamLeaderId },
      });
    }

    // Notify team leader once about all new agents
    const agentNames = agents.map((a) => a.name).join(", ");
    notifications.push({
      userId: teamLeaderId,
      type: "AGENT_ASSIGNED",
      priority: "NORMAL",
      title: "New Agents in Your Team",
      message: `${agents.length} new agent(s) have been added to your team by ${assigner?.name || "Admin"}: ${agentNames}`,
      actionUrl: "/team",
      actionLabel: "View Team",
      data: { agentIds },
    });

    await this.createBulkNotifications(prisma, notifications);
  }

  /**
   * Notify when batch is accepted
   */
  async notifyBatchAccepted(
    prisma: PrismaClient,
    batchId: number,
    teamLeaderId: number,
    customerCount: number,
  ) {
    await this.createNotification(prisma, {
      userId: teamLeaderId,
      type: "BATCH_ACCEPTED",
      priority: "NORMAL",
      title: "Batch Accepted",
      message: `Your batch with ${customerCount} customers has been accepted.`,
      actionUrl: `/allocations/batches/${batchId}`,
      actionLabel: "View Batch",
      data: { batchId, customerCount },
    });
  }

  /**
   * Notify when batch is rejected
   */
  async notifyBatchRejected(
    prisma: PrismaClient,
    batchId: number,
    teamLeaderId: number,
    reason?: string,
  ) {
    await this.createNotification(prisma, {
      userId: teamLeaderId,
      type: "BATCH_REJECTED",
      priority: "HIGH",
      title: "Batch Rejected",
      message:
        reason || "Your batch has been rejected. Please review and resubmit.",
      actionUrl: `/allocations/batches/${batchId}`,
      actionLabel: "View Batch",
      data: { batchId, reason },
    });
  }

  /**
   * Notify about commission calculation
   */
  async notifyCommissionCalculated(
    prisma: PrismaClient,
    agentId: number,
    amount: number,
    period: string,
  ) {
    await this.createNotification(prisma, {
      userId: agentId,
      type: "COMMISSION_CALCULATED",
      priority: "NORMAL",
      title: "Commission Calculated",
      message: `Your commission of ৳${amount} for ${period} has been calculated.`,
      actionUrl: "/commissions",
      actionLabel: "View Commissions",
      data: { amount, period },
    });
  }

  /**
   * Get all admin user IDs
   */
  public async getAdminUserIds(prisma: PrismaClient): Promise<number[]> {
    const admins = await prisma.user.findMany({
      where: {
        roles: {
          some: {
            role: {
              name: "ADMIN",
            },
          },
        },
      },
      select: { id: true },
    });
    return admins.map((a) => a.id);
  }
}

export default new NotificationService();
