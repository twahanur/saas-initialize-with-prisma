import redis from "../config/redis";

export class CacheService {
  private defaultTTL = 3600; // 1 hour in seconds

  /**
   * Get cached value by key
   */
  async get<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    if (!data) return null;
    try {
      return JSON.parse(data) as T;
    } catch {
      return data as unknown as T;
    }
  }

  /**
   * Set cache with optional TTL (in seconds)
   */
  async set(key: string, value: any, ttl?: number): Promise<void> {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    if (ttl) {
      await redis.setex(key, ttl, serialized);
    } else {
      await redis.setex(key, this.defaultTTL, serialized);
    }
  }

  /**
   * Delete a cache key
   */
  async del(key: string): Promise<void> {
    await redis.del(key);
  }

  /**
   * Delete multiple keys by pattern (e.g., "customers:*")
   */
  async delByPattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    return (await redis.exists(key)) === 1;
  }

  /**
   * Get remaining TTL of a key (in seconds)
   */
  async ttl(key: string): Promise<number> {
    return await redis.ttl(key);
  }

  /**
   * Increment a counter (useful for rate limiting)
   */
  async incr(key: string): Promise<number> {
    return await redis.incr(key);
  }

  /**
   * Set expiry on an existing key
   */
  async expire(key: string, seconds: number): Promise<void> {
    await redis.expire(key, seconds);
  }

  /**
   * Cache wrapper - get from cache or execute function and cache result
   */
  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }
    const data = await fetchFn();
    await this.set(key, data, ttl);
    return data;
  }
}

export const cacheService = new CacheService();
