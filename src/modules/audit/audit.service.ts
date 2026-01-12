import { PrismaClient, AuditAction } from "../../../node_modules/@prisma/client/tenant";
import { Request } from "express";

export interface AuditContext {
  userId?: number;
  userName?: string;
  userEmail?: string;
  organizationId?: number;
  ipAddress?: string;
  userAgent?: string;
  endpoint?: string;
  method?: string;
}

export interface AuditLogData {
  entityType: string;
  entityId: string;
  action: AuditAction;
  previousData?: any;
  newData?: any;
  changedFields?: string[];
  context?: AuditContext;
}

class AuditService {
  /**
   * Extract audit context from Express request
   */
  extractContext(req: Request): AuditContext {
    const user = (req as any).user;
    return {
      userId: user?.id,
      userName: user?.name,
      userEmail: user?.email,
      organizationId: user?.organizationId || (req as any).organizationId,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers["user-agent"],
      endpoint: req.originalUrl || req.url,
      method: req.method,
    };
  }

  /**
   * Calculate changed fields between old and new data
   */
  private calculateChangedFields(previousData: any, newData: any): string[] {
    if (!previousData || !newData) return [];

    const changed: string[] = [];
    const allKeys = new Set([
      ...Object.keys(previousData),
      ...Object.keys(newData),
    ]);

    allKeys.forEach((key) => {
      // Skip internal fields
      if (["password", "reset_token", "verification_token"].includes(key))
        return;

      const oldVal = previousData[key];
      const newVal = newData[key];

      // Deep comparison for objects/arrays
      if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        changed.push(key);
      }
    });

    return changed;
  }

  /**
   * Sanitize data before logging (remove sensitive fields)
   */
  private sanitizeData(data: any): any {
    if (!data) return null;

    const sanitized = { ...data };
    const sensitiveFields = [
      "password",
      "reset_token",
      "verification_token",
      "refresh_token",
    ];

    sensitiveFields.forEach((field) => {
      if (sanitized[field]) {
        sanitized[field] = "[REDACTED]";
      }
    });

    return sanitized;
  }

  /**
   * Log a CREATE operation
   */
  async logCreate(prisma: PrismaClient, data: AuditLogData) {
    try {
      return await prisma.auditLog.create({
        data: {
          organizationId: data.context?.organizationId || 1, // Default to organization 1 if not set
          entityType: data.entityType,
          entityId: data.entityId,
          action: AuditAction.CREATE,
          organizationId: 0,
          userId: data.context?.userId ?? null,
          userName: data.context?.userName ?? null,
          userEmail: data.context?.userEmail ?? null,
          newData: this.sanitizeData(data.newData) ?? undefined,
          changedFields: data.changedFields || [],
          ipAddress: data.context?.ipAddress ?? null,
          userAgent: data.context?.userAgent ?? null,
          endpoint: data.context?.endpoint ?? null,
          method: data.context?.method ?? null,
        },
      });
    } catch (error) {
      console.error("Audit log creation failed:", error);
      // Don't throw - audit logging should not break the main flow
    }
  }

  /**
   * Log an UPDATE operation
   */
  async logUpdate(prisma: PrismaClient, data: AuditLogData) {
    try {
      const changedFields =
        data.changedFields ||
        this.calculateChangedFields(data.previousData, data.newData);

      // Only log if there are actual changes
      if (changedFields.length === 0) return;

      return await prisma.auditLog.create({
        data: {
          organizationId: data.context?.organizationId || 1, // Default to organization 1 if not set
          entityType: data.entityType,
          entityId: data.entityId,
          action: AuditAction.UPDATE,
          organizationId: 0,
          userId: data.context?.userId ?? null,
          userName: data.context?.userName ?? null,
          userEmail: data.context?.userEmail ?? null,
          previousData: this.sanitizeData(data.previousData) ?? undefined,
          newData: this.sanitizeData(data.newData) ?? undefined,
          changedFields,
          ipAddress: data.context?.ipAddress ?? null,
          userAgent: data.context?.userAgent ?? null,
          endpoint: data.context?.endpoint ?? null,
          method: data.context?.method ?? null,
        },
      });
    } catch (error) {
      console.error("Audit log update failed:", error);
    }
  }

  /**
   * Log a DELETE operation
   */
  async logDelete(prisma: PrismaClient, data: AuditLogData) {
    try {
      return await prisma.auditLog.create({
        data: {
          organizationId: data.context?.organizationId || 1, // Default to organization 1 if not set
          entityType: data.entityType,
          entityId: data.entityId,
          action: AuditAction.DELETE,
          organizationId: 0,
          userId: data.context?.userId ?? null,
          userName: data.context?.userName ?? null,
          userEmail: data.context?.userEmail ?? null,
          previousData: this.sanitizeData(data.previousData) ?? undefined,
          changedFields: [],
          ipAddress: data.context?.ipAddress ?? null,
          userAgent: data.context?.userAgent ?? null,
          endpoint: data.context?.endpoint ?? null,
          method: data.context?.method ?? null,
        },
      });
    } catch (error) {
      console.error("Audit log delete failed:", error);
    }
  }

  /**
   * Log a custom action (LOGIN, LOGOUT, EXPORT, IMPORT, etc.)
   */
  async logAction(
    prisma: PrismaClient,
    entityType: string,
    entityId: string,
    action: AuditAction,
    context?: AuditContext,
    metadata?: any,
  ) {
    try {
      return await prisma.auditLog.create({
        data: {
          organizationId: context?.organizationId || 1, // Default to organization 1 if not set
          entityType,
          entityId,
          action,
          organizationId: 0,
          userId: context?.userId ?? null,
          userName: context?.userName ?? null,
          userEmail: context?.userEmail ?? null,
          newData: metadata ? this.sanitizeData(metadata) : undefined,
          changedFields: [],
          ipAddress: context?.ipAddress ?? null,
          userAgent: context?.userAgent ?? null,
          endpoint: context?.endpoint ?? null,
          method: context?.method ?? null,
        },
      });
    } catch (error) {
      console.error("Audit log action failed:", error);
    }
  }

  /**
   * Get audit history for a specific entity
   */
  async getEntityHistory(
    prisma: PrismaClient,
    entityType: string,
    entityId: string,
    options?: {
      limit?: number;
      offset?: number;
      action?: AuditAction;
    },
  ) {
    const where: any = { entityType, entityId };
    if (options?.action) {
      where.action = options.action;
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: options?.limit || 50,
        skip: options?.offset || 0,
        include: {
          user: {
            select: {
              id: true,
              userId: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      total,
      limit: options?.limit || 50,
      offset: options?.offset || 0,
    };
  }

  /**
   * Get all actions performed by a specific user
   */
  async getUserActions(
    prisma: PrismaClient,
    userId: number,
    options?: {
      limit?: number;
      offset?: number;
      entityType?: string;
      action?: AuditAction;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const where: any = { userId };

    if (options?.entityType) {
      where.entityType = options.entityType;
    }
    if (options?.action) {
      where.action = options.action;
    }
    if (options?.startDate || options?.endDate) {
      where.createdAt = {};
      if (options.startDate) where.createdAt.gte = options.startDate;
      if (options.endDate) where.createdAt.lte = options.endDate;
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: options?.limit || 50,
        skip: options?.offset || 0,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      total,
      limit: options?.limit || 50,
      offset: options?.offset || 0,
    };
  }

  /**
   * Get recent audit logs across all entities
   */
  async getRecentLogs(prisma: PrismaClient, options?: {
    limit?: number;
    offset?: number;
    entityType?: string;
    action?: AuditAction;
  }) {
    const where: any = {};

    if (options?.entityType) {
      where.entityType = options.entityType;
    }
    if (options?.action) {
      where.action = options.action;
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: options?.limit || 100,
        skip: options?.offset || 0,
        include: {
          user: {
            select: {
              id: true,
              userId: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      total,
      limit: options?.limit || 100,
      offset: options?.offset || 0,
    };
  }

  /**
   * Get audit statistics
   */
  async getStatistics(prisma: PrismaClient, options?: {
    userId?: number;
    entityType?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = {};

    if (options?.userId) where.userId = options.userId;
    if (options?.entityType) where.entityType = options.entityType;
    if (options?.startDate || options?.endDate) {
      where.createdAt = {};
      if (options.startDate) where.createdAt.gte = options.startDate;
      if (options.endDate) where.createdAt.lte = options.endDate;
    }

    const stats = await prisma.auditLog.groupBy({
      by: ["action", "entityType"],
      where,
      _count: true,
    });

    return {
      byAction: stats.reduce(
        (acc, item) => {
          acc[item.action] = (acc[item.action] || 0) + item._count;
          return acc;
        },
        {} as Record<string, number>,
      ),
      byEntityType: stats.reduce(
        (acc, item) => {
          acc[item.entityType] = (acc[item.entityType] || 0) + item._count;
          return acc;
        },
        {} as Record<string, number>,
      ),
      byActionAndEntity: stats.map((item) => ({
        action: item.action,
        entityType: item.entityType,
        count: item._count,
      })),
    };
  }
}

export default new AuditService();
