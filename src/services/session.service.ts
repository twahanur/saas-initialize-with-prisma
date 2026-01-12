import redis from "../config/redis";
import crypto from "crypto";

interface SessionData {
  userId: number;
  email?: string;
  role?: string;
  [key: string]: any;
}

export class SessionService {
  private prefix = "session:";
  private defaultTTL = 24 * 60 * 60; // 24 hours in seconds

  /**
   * Create a new session and return session ID
   */
  async create(data: SessionData, ttl?: number): Promise<string> {
    const sessionId = crypto.randomBytes(32).toString("hex");
    const key = `${this.prefix}${sessionId}`;
    
    await redis.setex(key, ttl || this.defaultTTL, JSON.stringify({
      ...data,
      createdAt: new Date().toISOString(),
    }));

    return sessionId;
  }

  /**
   * Get session data by session ID
   */
  async get(sessionId: string): Promise<SessionData | null> {
    const key = `${this.prefix}${sessionId}`;
    const data = await redis.get(key);
    
    if (!data) return null;
    
    try {
      return JSON.parse(data) as SessionData;
    } catch {
      return null;
    }
  }

  /**
   * Update session data
   */
  async update(sessionId: string, data: Partial<SessionData>): Promise<boolean> {
    const key = `${this.prefix}${sessionId}`;
    const existing = await this.get(sessionId);
    
    if (!existing) return false;

    const ttl = await redis.ttl(key);
    await redis.setex(key, ttl > 0 ? ttl : this.defaultTTL, JSON.stringify({
      ...existing,
      ...data,
      updatedAt: new Date().toISOString(),
    }));

    return true;
  }

  /**
   * Destroy session
   */
  async destroy(sessionId: string): Promise<void> {
    const key = `${this.prefix}${sessionId}`;
    await redis.del(key);
  }

  /**
   * Extend session TTL
   */
  async touch(sessionId: string, ttl?: number): Promise<boolean> {
    const key = `${this.prefix}${sessionId}`;
    const exists = await redis.exists(key);
    
    if (!exists) return false;
    
    await redis.expire(key, ttl || this.defaultTTL);
    return true;
  }

  /**
   * Get all sessions for a user
   */
  async getUserSessions(userId: number): Promise<string[]> {
    const keys = await redis.keys(`${this.prefix}*`);
    const sessions: string[] = [];

    for (const key of keys) {
      const data = await redis.get(key);
      if (data) {
        try {
          const parsed = JSON.parse(data);
          if (parsed.userId === userId) {
            sessions.push(key.replace(this.prefix, ""));
          }
        } catch {}
      }
    }

    return sessions;
  }

  /**
   * Destroy all sessions for a user (logout everywhere)
   */
  async destroyUserSessions(userId: number): Promise<number> {
    const sessions = await this.getUserSessions(userId);
    
    for (const sessionId of sessions) {
      await this.destroy(sessionId);
    }

    return sessions.length;
  }

  /**
   * Check if session exists and is valid
   */
  async isValid(sessionId: string): Promise<boolean> {
    const key = `${this.prefix}${sessionId}`;
    return (await redis.exists(key)) === 1;
  }
}

export const sessionService = new SessionService();
