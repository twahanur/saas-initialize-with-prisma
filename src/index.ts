import cors from "cors";
import "dotenv/config";
import express, { Request, Response } from "express";
import helmet from "helmet";
import { createServer } from "http";
import prisma from "./config/database";
import correlationIdMiddleware from "./middlewares/correlationIdMiddleware";
import errorHandler from "./middlewares/errorHandler";
import auditRoutes from "./modules/audit/audit.routes";
import authRoute from "./modules/auth/auth.routes";
import healthRouter from "./routes/health";
import websocketService from "./services/websocket.service";
import { httpLogger, logInfo } from "./utils/logger";

import cookieParser from "cookie-parser";
import { ApplicationService } from "./application.service";
import { GracefulShutdown } from "./utils/gracefulShutdown";
import { apiRateLimiter } from "./middlewares/rateLimiter";

import landlordRoleRoutes from "./modules/role/landlord-role.routes";
import landlordUserRoutes from "./modules/user/landlord-user.routes";

// Multi-tenant SaaS routes
import {
  organizationRoutes,
  adminOrganizationRoutes,
  subscriptionRoutes,
} from "./modules/organization";

const app = express();
const port = Number(process.env.PORT || 3000);
const applicationService = new ApplicationService();
app.use(cookieParser());

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        "http://localhost:5173",
        "http://localhost:3000",
        "https://optiluxbd-crm-system.vercel.app",
        "https://optiluxbd-crm-frontend.vercel.app",
        "https://optiluxbd-crm-frontend-delta.vercel.app",
      ];
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  }),
);
app.use(helmet());
app.use(express.json());

// Attach correlation/request ID early so all logs & errors include it
app.use(correlationIdMiddleware);

// Add Pino HTTP logging middleware
app.use(httpLogger);

// Root route - API information with HTML rendering
app.get("/", (req: Request, res: Response) => {
  applicationService.applicationData(req, res);
});

// Apply global rate limiting to all API routes (100 requests per minute)
app.use("/api/v1", apiRateLimiter);

// Multi-tenant Middleware
import { tenantMiddleware } from "./middlewares/tenantMiddleware";
app.use(tenantMiddleware);

app.use("/api/v1", healthRouter);
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/audit", auditRoutes);

// Multi-tenant SaaS routes
app.use("/api/v1/organizations", organizationRoutes);
app.use("/api/v1/admin/organizations", adminOrganizationRoutes);
app.use("/api/v1/admin/roles", landlordRoleRoutes);
app.use("/api/v1/admin/users", landlordUserRoutes);
app.use("/api/v1/subscriptions", subscriptionRoutes);

// Global Settings (Landlord)
import { globalSettingsRoutes } from "./modules/settings/global-settings.routes";
app.use("/api/v1/admin/settings", globalSettingsRoutes);

// Analytics (Landlord)
import { analyticsRoutes } from "./modules/analytics/analytics.routes";
app.use("/api/v1/admin/analytics", analyticsRoutes);

// Support System
import { supportRoutes } from "./modules/support/support.routes";
app.use("/api/v1/support", supportRoutes);

// Broadcast System
import { broadcastRoutes } from "./modules/broadcast/broadcast.routes";
app.use("/api/v1", broadcastRoutes);

// app.use("/api/v1/settings", settingRoutes);

app.use(errorHandler);

// Create HTTP server
const server = createServer(app);

// Initialize WebSocket
websocketService.initialize(server);

// Initialize graceful shutdown
const gracefulShutdown = new GracefulShutdown(server, prisma);
gracefulShutdown.setupShutdownHandlers();

// Start server
server.listen(port, '0.0.0.0', () => {
  logInfo("Server started successfully", {
    port,
    environment: process.env.NODE_ENV || "development",
    healthCheck: `http://localhost:${port}/api/v1/health`,
  });
});