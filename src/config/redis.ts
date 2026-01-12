import Redis from "ioredis";

// Redis connection options for Upstash with TLS
export const redisConnection = {
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  tls: process.env.REDIS_TLS === "true" ? {} : undefined,
  maxRetriesPerRequest: null, // Required for BullMQ
  enableReadyCheck: false,
};

// Create Redis client with Upstash TLS support
const isTest = process.env.NODE_ENV === 'test';
const redis = new Redis({
  ...redisConnection,
  lazyConnect: true, // Don't connect immediately
});

if (!isTest) {
  redis.connect().catch((err) => {
    console.error('❌ Redis connection error:', err.message);
  });
}

redis.on("connect", () => {
  console.log("✅ Redis connected");
});

redis.on("error", (err) => {
  console.error("❌ Redis error:", err.message);
});

// Create a separate client for pub/sub (subscriber)
export const redisSub = new Redis(redisConnection);
redisSub.on("error", (err) => {
  console.error("❌ Redis Sub error:", err.message);
});

// Create a separate client for pub/sub (publisher)
export const redisPub = new Redis(redisConnection);
redisPub.on("error", (err) => {
  console.error("❌ Redis Pub error:", err.message);
});

export default redis;
