import { PrismaClient } from "../../node_modules/@prisma/client/landlord";
import { createDatabaseLogger } from "../utils/logger";

const dbLogger = createDatabaseLogger();

// Create Prisma client with logging configuration
export const createPrismaClient = () => {
  const isDevelopment = process.env.NODE_ENV !== "production";

  return new PrismaClient({
    log: [
      {
        emit: "event",
        level: "query",
      },
      {
        emit: "event",
        level: "error",
      },
      {
        emit: "event",
        level: "info",
      },
      {
        emit: "event",
        level: "warn",
      },
    ],
    errorFormat: isDevelopment ? "pretty" : "minimal",
  });
};

// Setup Prisma event listeners for logging
export const setupPrismaLogging = (prisma: PrismaClient) => {
  // Log database queries in development
  if (process.env.NODE_ENV !== "production") {
    prisma.$on("query" as never, (e: any) => {
      dbLogger.debug(
        {
          query: e.query,
          params: e.params,
          duration: `${e.duration}ms`,
          target: e.target,
        },
        "Database query executed",
      );
    });
  }

  // Log database errors
  prisma.$on("error" as never, (e: any) => {
    dbLogger.error(
      {
        target: e.target,
        message: e.message,
      },
      "Database error occurred",
    );
  });

  // Log database info events
  prisma.$on("info" as never, (e: any) => {
    dbLogger.info(
      {
        target: e.target,
        message: e.message,
      },
      "Database info",
    );
  });

  // Log database warnings
  prisma.$on("warn" as never, (e: any) => {
    dbLogger.warn(
      {
        target: e.target,
        message: e.message,
      },
      "Database warning",
    );
  });
};

// Create and configure Prisma client
const prisma = createPrismaClient();
setupPrismaLogging(prisma);

export default prisma;
