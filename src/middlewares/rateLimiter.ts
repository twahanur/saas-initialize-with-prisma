import { Request, Response, NextFunction } from "express";
import redis from "../config/redis";

interface RateLimitOptions {
  windowMs?: number; // Time window in milliseconds
  max?: number; // Max requests per window
  keyPrefix?: string; // Redis key prefix
  message?: string; // Error message
  skipFailedRequests?: boolean;
  keyGenerator?: (req: Request) => string;
}

/**
 * Redis-based Rate Limiter Middleware
 */
export function rateLimiter(options: RateLimitOptions = {}) {
  const {
    windowMs = 60 * 1000, // 1 minute default
    max = 100, // 100 requests per minute default
    keyPrefix = "rl:",
    message = "Too many requests, please try again later.",
    skipFailedRequests = false,
    keyGenerator = (req: Request) => req.ip || "unknown",
  } = options;

  const windowSeconds = Math.ceil(windowMs / 1000);

  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `${keyPrefix}${keyGenerator(req)}`;

    try {
      const current = await redis.incr(key);

      // Set expiry on first request
      if (current === 1) {
        await redis.expire(key, windowSeconds);
      }

      // Get remaining TTL
      const ttl = await redis.ttl(key);

      // Set rate limit headers
      res.setHeader("X-RateLimit-Limit", max);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, max - current));
      res.setHeader("X-RateLimit-Reset", Date.now() + ttl * 1000);

      if (current > max) {
        res.setHeader("Retry-After", ttl);
        return res.status(429).json({
          error: "Too Many Requests",
          message,
          retryAfter: ttl,
        });
      }

      // If skipFailedRequests, decrement on error responses
      if (skipFailedRequests) {
        res.on("finish", async () => {
          if (res.statusCode >= 400) {
            await redis.decr(key);
          }
        });
      }

      next();
    } catch (error) {
      console.error("Rate limiter error:", error);
      // Fail open - allow request if Redis fails
      next();
    }
  };
}

/**
 * Stricter rate limiter for sensitive endpoints (login, register, etc.)
 */
export const authRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per 15 minutes
  keyPrefix: "rl:auth:",
  message: "Too many login attempts. Please try again after 15 minutes.",
  keyGenerator: (req) => `${req.ip}:${req.body?.email || req.body?.phone || "unknown"}`,
});

/**
 * API rate limiter - general endpoints
 */
export const apiRateLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  keyPrefix: "rl:api:",
});

/**
 * Strict rate limiter for file uploads
 */
export const uploadRateLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  keyPrefix: "rl:upload:",
  message: "Upload limit reached. Please try again later.",
});
