const pino = require("pino");
const pinoHttp = require("pino-http");
import { join } from "path";
import { mkdirSync } from "fs";
import type { Request, Response } from "express";

// Determine log level based on environment
const getLogLevel = (): string => {
  const env = process.env.NODE_ENV || "development";
  const logLevel = process.env.LOG_LEVEL;

  if (logLevel) return logLevel;

  switch (env) {
    case "production":
      return "info";
    case "test":
      return "silent";
    default:
      return "debug";
  }
};

// Get log file directory from environment variable
const getLogFilePath = (): string => {
  const logDir = process.env.LOG_FILE_PATH || "./logs";
  const fileName = `app-${new Date().toISOString().split("T")[0]}.log`;
  const fullPath = join(logDir, fileName);

  // Ensure directory exists
  try {
    mkdirSync(logDir, { recursive: true });
  } catch (error) {
    // Ignore if directory already exists
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
      console.warn("Failed to create log directory:", error);
    }
  }

  return fullPath;
};

const isDevelopment = process.env.NODE_ENV !== "production";
const enableFileLogging = process.env.ENABLE_FILE_LOGGING === "true";
const useMultipleTransports = enableFileLogging;

// Create base logger configuration
const createLogger = () => {
  const baseConfig: any = {
    level: getLogLevel(),
    timestamp: () => `,"time":"${new Date().toISOString()}"`,
    // Only add formatters when not using multiple transports
    ...(useMultipleTransports
      ? {}
      : {
          formatters: {
            level: (label: string) => ({ level: label }),
          },
        }),
    serializers: {
      req: pino.stdSerializers.req,
      res: pino.stdSerializers.res,
      err: pino.stdSerializers.err,
    },
  };

  // Create transport targets
  const targets: any[] = [];

  // Development configuration with pretty printing to console
  if (isDevelopment) {
    targets.push({
      target: "pino-pretty",
      level: getLogLevel(),
      options: {
        colorize: true,
        translateTime: "SYS:yyyy-mm-dd HH:MM:ss",
        ignore: "pid,hostname",
        singleLine: false,
        hideObject: false,
      },
    });
  } else {
    // Production console logging (structured JSON)
    targets.push({
      target: "pino/file",
      level: getLogLevel(),
      options: {
        destination: 1, // stdout
      },
    });
  }

  // Add file logging if enabled
  if (enableFileLogging) {
    targets.push({
      target: "pino/file",
      level: getLogLevel(),
      options: {
        destination: getLogFilePath(),
      },
    });
  }

  // Configure logger with transports
  if (useMultipleTransports && targets.length > 1) {
    return pino({
      ...baseConfig,
      transport: {
        targets,
      },
      base: isDevelopment
        ? undefined
        : {
            pid: process.pid,
            hostname: process.env.HOSTNAME || require("os").hostname(),
            service: "OptiluxBD-CRM-System",
            version: process.env.npm_package_version || "1.0.0",
          },
    });
  } else {
    // Single target configuration
    return pino({
      ...baseConfig,
      transport: targets[0],
      base: isDevelopment
        ? undefined
        : {
            pid: process.pid,
            hostname: process.env.HOSTNAME || require("os").hostname(),
            service: "OptiluxBD-CRM-System",
            version: process.env.npm_package_version || "1.0.0",
          },
    });
  }
};

// Create the main logger instance
export const logger = createLogger();

// Create HTTP logger middleware
export const httpLogger = pinoHttp({
  logger,
  customLogLevel: (req: Request, res: Response, err?: any) => {
    if (res.statusCode >= 400 && res.statusCode < 500) {
      return "warn";
    } else if (res.statusCode >= 500 || err) {
      return "error";
    } else if (res.statusCode >= 300 && res.statusCode < 400) {
      return "info";
    }
    return "info";
  },
  customSuccessMessage: (req: Request, res: Response) => {
    if (req.url === "/api/health") {
      return `${req.method} ${req.url} completed`; // Return message even for health checks
    }
    return `${req.method} ${req.url} completed`;
  },
  customErrorMessage: (req: Request, res: Response, err?: any) => {
    return `${req.method} ${req.url} failed with error: ${err.message}`;
  },
  customAttributeKeys: {
    req: "request",
    res: "response",
    err: "error",
    responseTime: "duration",
  },
  serializers: {
    req: (req: Request) => ({
      method: req.method,
      url: req.url,
      id: (req as any).id || (req as any).requestId,
      headers: {
        "user-agent": req.headers["user-agent"],
        "content-type": req.headers["content-type"],
        authorization: req.headers.authorization ? "[REDACTED]" : undefined,
      },
      remoteAddress: (req as any).remoteAddress,
      remotePort: (req as any).remotePort,
    }),
    res: (res: Response) => ({
      statusCode: res.statusCode,
      headers: {
        "content-type": res.get
          ? res.get("content-type")
          : res.getHeader?.("content-type"),
        "content-length": res.get
          ? res.get("content-length")
          : res.getHeader?.("content-length"),
      },
    }),
  },
  // Skip health check logs in production
  autoLogging: {
    ignore: (req: Request) => {
      return process.env.NODE_ENV === "production" && req.url === "/api/health";
    },
  },
});

// Utility functions for structured logging
export const createChildLogger = (context: Record<string, any>) => {
  return logger.child(context);
};

export const logError = (error: Error, context?: Record<string, any>) => {
  logger.error({ err: error, ...context }, error.message);
};

export const logInfo = (message: string, context?: Record<string, any>) => {
  logger.info(context, message);
};

export const logWarn = (message: string, context?: Record<string, any>) => {
  logger.warn(context, message);
};

export const logDebug = (message: string, context?: Record<string, any>) => {
  logger.debug(context, message);
};

// Database logger for Prisma
export const createDatabaseLogger = () => {
  return createChildLogger({ component: "database" });
};

// Service logger factory
export const createServiceLogger = (serviceName: string) => {
  return createChildLogger({ service: serviceName });
};

export default logger;
