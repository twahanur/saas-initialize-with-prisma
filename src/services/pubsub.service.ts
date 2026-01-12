import { redisPub, redisSub } from "../config/redis";

type MessageHandler = (message: string, channel: string) => void;

class PubSubService {
  private handlers: Map<string, Set<MessageHandler>> = new Map();
  private initialized = false;

  constructor() {
    this.init();
  }

  private init() {
    if (this.initialized) return;

    redisSub.on("message", (channel: string, message: string) => {
      const channelHandlers = this.handlers.get(channel);
      if (channelHandlers) {
        channelHandlers.forEach((handler) => {
          try {
            handler(message, channel);
          } catch (error) {
            console.error(`PubSub handler error on channel ${channel}:`, error);
          }
        });
      }
    });

    redisSub.on("pmessage", (pattern: string, channel: string, message: string) => {
      const patternHandlers = this.handlers.get(pattern);
      if (patternHandlers) {
        patternHandlers.forEach((handler) => {
          try {
            handler(message, channel);
          } catch (error) {
            console.error(`PubSub pattern handler error on ${pattern}:`, error);
          }
        });
      }
    });

    this.initialized = true;
    console.log("✅ PubSub service initialized");
  }

  /**
   * Publish a message to a channel
   */
  async publish(channel: string, message: any): Promise<number> {
    const data = typeof message === "string" ? message : JSON.stringify(message);
    return await redisPub.publish(channel, data);
  }

  /**
   * Subscribe to a channel
   */
  async subscribe(channel: string, handler: MessageHandler): Promise<void> {
    if (!this.handlers.has(channel)) {
      this.handlers.set(channel, new Set());
      await redisSub.subscribe(channel);
    }
    this.handlers.get(channel)!.add(handler);
  }

  /**
   * Subscribe to channels matching a pattern (e.g., "notifications:*")
   */
  async psubscribe(pattern: string, handler: MessageHandler): Promise<void> {
    if (!this.handlers.has(pattern)) {
      this.handlers.set(pattern, new Set());
      await redisSub.psubscribe(pattern);
    }
    this.handlers.get(pattern)!.add(handler);
  }

  /**
   * Unsubscribe from a channel
   */
  async unsubscribe(channel: string, handler?: MessageHandler): Promise<void> {
    const channelHandlers = this.handlers.get(channel);
    if (!channelHandlers) return;

    if (handler) {
      channelHandlers.delete(handler);
      if (channelHandlers.size === 0) {
        this.handlers.delete(channel);
        await redisSub.unsubscribe(channel);
      }
    } else {
      this.handlers.delete(channel);
      await redisSub.unsubscribe(channel);
    }
  }

  /**
   * Unsubscribe from a pattern
   */
  async punsubscribe(pattern: string, handler?: MessageHandler): Promise<void> {
    const patternHandlers = this.handlers.get(pattern);
    if (!patternHandlers) return;

    if (handler) {
      patternHandlers.delete(handler);
      if (patternHandlers.size === 0) {
        this.handlers.delete(pattern);
        await redisSub.punsubscribe(pattern);
      }
    } else {
      this.handlers.delete(pattern);
      await redisSub.punsubscribe(pattern);
    }
  }
}

export const pubSubService = new PubSubService();

// ============== CHANNEL CONSTANTS ==============
export const CHANNELS = {
  // Order events
  ORDER_CREATED: "orders:created",
  ORDER_UPDATED: "orders:updated",
  ORDER_DELETED: "orders:deleted",
  ORDER_STATUS_CHANGED: "orders:status",

  // Customer events
  CUSTOMER_CREATED: "customers:created",
  CUSTOMER_UPDATED: "customers:updated",

  // Notification events
  NOTIFICATION: "notifications:global",
  USER_NOTIFICATION: (userId: number) => `notifications:user:${userId}`,

  // Real-time updates
  DASHBOARD_UPDATE: "dashboard:update",
  AGENT_ACTIVITY: "agents:activity",
};

// ============== EXAMPLE USAGE ==============
/*
// Publishing an event (from any service)
import { pubSubService, CHANNELS } from "./pubsub.service";

await pubSubService.publish(CHANNELS.ORDER_CREATED, {
  orderId: 123,
  customerId: 456,
  amount: 1000,
});

// Subscribing to events (e.g., in WebSocket service)
pubSubService.subscribe(CHANNELS.ORDER_CREATED, (message, channel) => {
  const data = JSON.parse(message);
  console.log("New order:", data);
  // Broadcast to WebSocket clients
});

// Subscribe to all notification channels
pubSubService.psubscribe("notifications:*", (message, channel) => {
  console.log(`Notification on ${channel}:`, message);
});
*/
