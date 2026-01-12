import { Server as HTTPServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { PrismaClient } from "../../node_modules/@prisma/client/tenant";
import { TenantConnectionManager } from "../providers/DatabaseProvider";

interface AuthenticatedSocket extends Socket {
  userId?: number;
  tenantSlug?: string;
}

class WebSocketService {
  private io: Server | null = null;
  private userSockets: Map<number, Set<string>> = new Map(); // userId -> socketIds
  private socketTenants: Map<string, string> = new Map(); // socketId -> tenantSlug
  // key is `${targetId}:${reportType}` -> timeout
  private refreshTimers: Map<string, NodeJS.Timeout> = new Map();

  initialize(httpServer: HTTPServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: (origin, callback) => {
          const allowed = [
            "http://localhost:5173",
            "http://localhost:3000",
            "https://optiluxbd-crm.vercel.app",
            "https://optiluxbd-crm-frontend.vercel.app",
          ];
          if (!origin || allowed.includes(origin)) return callback(null, true);
          callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
      },
      path: "/socket.io",
      transports: ["websocket", "polling"],
    });

    // WebSocket Authentication
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        let token: string | undefined;
        if (socket.handshake.headers.cookie) {
          const cookiesArray = socket.handshake.headers.cookie.split("; ");
          const tokenCookie = cookiesArray.find((c) =>
            c.startsWith("accessToken="),
          );
          token = tokenCookie?.split("=")[1];
        }
        if (!token) token = socket.handshake.auth?.token as string | undefined;
        if (!token)
          token = socket.handshake.headers.authorization?.replace(
            "Bearer ",
            "",
          );

        if (!token) return next(new Error("No token provided"));

        const decoded: any = jwt.verify(
          token,
          process.env.JWT_SECRET as string,
        );
        if (!decoded || !decoded.userId || !decoded.tenantSlug)
          return next(new Error("Invalid token"));

        // Get tenant-specific Prisma client
        const tenantManager = TenantConnectionManager.getInstance();
        const tenantPrisma = await tenantManager.getTenantClient(decoded.tenantSlug);

        const user = await tenantPrisma.user.findUnique({
          where: { id: decoded.userId },
          select: { id: true, is_active: true },
        });

        if (!user || !user.is_active)
          return next(new Error("User not found or inactive"));

        socket.userId = user.id;
        socket.tenantSlug = decoded.tenantSlug;
        next();
      } catch (err) {
        console.error("Socket Auth Error:", err);
        next(new Error("Invalid token"));
      }
    });

    // On connection
    this.io.on("connection", (socket: AuthenticatedSocket) => {
      const userId = socket.userId!;
      const tenantSlug = socket.tenantSlug!;
      
      console.log(`User ${userId} (tenant: ${tenantSlug}) connected (${socket.id})`);

      if (!this.userSockets.has(userId))
        this.userSockets.set(userId, new Set());
      this.userSockets.get(userId)!.add(socket.id);
      this.socketTenants.set(socket.id, tenantSlug);

      socket.join(`user:${userId}`);

      (async () => {
        try {
          const tenantManager = TenantConnectionManager.getInstance();
          const tenantPrisma = await tenantManager.getTenantClient(tenantSlug);
          
          const leaderCount = await tenantPrisma.teamMember.count({
            where: { leaderId: userId },
          });
          if (leaderCount > 0) {
            socket.join(`leader:${userId}`);
            console.log(`User ${userId} joined leader room leader:${userId}`);
          }
        } catch (err) {
          console.error(
            "Error checking leader membership for socket join:",
            err,
          );
        }
      })();

      this.sendUnreadCount(userId, tenantSlug).catch((e) => console.error(e));

      socket.on("notification:read", async (notificationId: number) => {
        try {
          const tenantManager = TenantConnectionManager.getInstance();
          const tenantPrisma = await tenantManager.getTenantClient(tenantSlug);
          
          await tenantPrisma.notification.updateMany({
            where: { id: notificationId, userId },
            data: { isRead: true, readAt: new Date() },
          });
          this.sendUnreadCount(userId, tenantSlug).catch((e) => console.error(e));
        } catch (err) {
          console.error(err);
        }
      });

      socket.on("notification:delete", async (notificationId: number) => {
        try {
          const tenantManager = TenantConnectionManager.getInstance();
          const tenantPrisma = await tenantManager.getTenantClient(tenantSlug);
          
          await tenantPrisma.notification.deleteMany({
            where: { id: notificationId, userId },
          });
          socket.emit("notification:deleted", { notificationId });
          this.sendUnreadCount(userId, tenantSlug).catch((e) => console.error(e));
        } catch (err) {
          console.error(err);
        }
      });

      socket.on("notification:readAll", async () => {
        try {
          const tenantManager = TenantConnectionManager.getInstance();
          const tenantPrisma = await tenantManager.getTenantClient(tenantSlug);
          
          await tenantPrisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true, readAt: new Date() },
          });
          this.sendUnreadCount(userId, tenantSlug).catch((e) => console.error(e));
        } catch (err) {
          console.error(err);
        }
      });

      socket.on("disconnect", () => {
        console.log(`User ${userId} (tenant: ${tenantSlug}) disconnected (${socket.id})`);
        const set = this.userSockets.get(userId);
        if (set) {
          set.delete(socket.id);
          if (set.size === 0) this.userSockets.delete(userId);
        }
        this.socketTenants.delete(socket.id);
      });

      socket.on("error", (err) =>
        console.error(`WS Error [User ${userId}, Tenant ${tenantSlug}]:`, err),
      );
    });

    console.log("✅ WebSocket server initialized");
    return this.io;
  }

  // Emit a small delta for a report type to target rooms (leader/user)
  emitReportDelta(
    reportType: string,
    targetIds: number[],
    delta: any,
    roomKind: "leader" | "user" | "admin" = "admin",
  ) {
    if (!this.io) return;
    const event = `report:${reportType}:update`;
    for (const id of targetIds) {
      const room =
        roomKind === "leader"
          ? `leader:${id}`
          : roomKind === "user"
            ? `user:${id}`
            : `admin:${id}`;
      this.io.to(room).emit(event, { reportType, delta });
    }
  }

  // Schedule a debounced authoritative refresh for a reportType and target (e.g., leaderId)
  // filters can include startDate/endDate or other params needed by the report generator
  scheduleReportRefresh(
    targetId: number,
    tenantSlug: string,
    reportType: string,
    filters: any = {},
    delayMs = 1000,
  ) {
    if (!this.io) return;
    const key = `${tenantSlug}:${targetId}:${reportType}`;
    const existing = this.refreshTimers.get(key);
    if (existing) clearTimeout(existing);

    const t = setTimeout(async () => {
      try {
        const tenantManager = TenantConnectionManager.getInstance();
        const tenantPrisma = await tenantManager.getTenantClient(tenantSlug);
        
        const now = new Date();
        const start = filters.startDate
          ? new Date(filters.startDate)
          : new Date(now);
        const end = filters.endDate ? new Date(filters.endDate) : new Date(now);
        if (!filters.startDate) start.setHours(0, 0, 0, 0);
        if (!filters.endDate) end.setHours(23, 59, 59, 999);

        let report: any = null;
        // Report service not available - emit refresh needed event
        this.io!.to(`leader:${targetId}`).emit(
          `report:${reportType}:refreshNeeded`,
          { reportType, filters },
        );
      } catch (err) {
        console.error(
          "Failed to generate/emit report",
          reportType,
          "for target",
          targetId,
          "tenant",
          tenantSlug,
          err,
        );
      } finally {
        this.refreshTimers.delete(key);
      }
    }, delayMs);

    this.refreshTimers.set(key, t);
  }

  // Backwards-compatible wrapper
  scheduleTeamReportRefresh(leaderId: number, tenantSlug: string, delayMs = 1000) {
    this.scheduleReportRefresh(leaderId, tenantSlug, "team", {}, delayMs);
  }

  async sendNotificationToUser(userId: number, tenantSlug: string, notification: any) {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit("notification:new", notification);
    this.sendUnreadCount(userId, tenantSlug).catch((e) => console.error(e));
  }

  async sendNotificationToUsers(userIds: number[], tenantSlug: string, notification: any) {
    for (const id of userIds)
      await this.sendNotificationToUser(id, tenantSlug, notification);
  }

  async sendUnreadCount(userId: number, tenantSlug: string) {
    if (!this.io) return;
    try {
      const tenantManager = TenantConnectionManager.getInstance();
      const tenantPrisma = await tenantManager.getTenantClient(tenantSlug);
      
      const count = await tenantPrisma.notification.count({
        where: { userId, isRead: false },
      });
      this.io.to(`user:${userId}`).emit("notification:unreadCount", { count });
    } catch (err) {
      console.error(err);
    }
  }

  disconnectUser(userId: number) {
    const sockets = this.userSockets.get(userId);
    if (!sockets || !this.io) return;
    sockets.forEach((id) => {
      this.io!.sockets.sockets.get(id)?.disconnect(true);
      this.socketTenants.delete(id);
    });
    this.userSockets.delete(userId);
  }

  isUserOnline(userId: number) {
    return this.userSockets.has(userId);
  }

  getOnlineUsersCount() {
    return this.userSockets.size;
  }

  getOnlineUserIds() {
    return [...this.userSockets.keys()];
  }

  getIO() {
    return this.io;
  }
}

export default new WebSocketService();
