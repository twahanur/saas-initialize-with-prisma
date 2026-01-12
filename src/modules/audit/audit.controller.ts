import { Request, Response } from "express";
import auditService from "./audit.service";
import { AuditAction } from "../../../node_modules/@prisma/client/tenant";

class AuditController {
  /**
   * Get audit history for a specific entity
   * GET /audit/entity/:entityType/:entityId
   */
  async getEntityHistory(req: Request, res: Response) {
    try {
      const { entityType, entityId } = req.params;
      const {
        limit = "50",
        offset = "0",
        action,
      } = req.query as {
        limit?: string;
        offset?: string;
        action?: AuditAction;
      };

      const result = await auditService.getEntityHistory(
        (req as any).tenantPrisma,
        entityType,
        entityId,
        {
          limit: parseInt(limit),
          offset: parseInt(offset),
          action,
        }
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error fetching entity history:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch entity history",
        error: error.message,
      });
    }
  }

  /**
   * Get all actions performed by a specific user
   * GET /audit/user/:userId
   */
  async getUserActions(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const {
        limit = "50",
        offset = "0",
        entityType,
        action,
        startDate,
        endDate,
      } = req.query as {
        limit?: string;
        offset?: string;
        entityType?: string;
        action?: AuditAction;
        startDate?: string;
        endDate?: string;
      };

      const result = await auditService.getUserActions(
        (req as any).tenantPrisma,
        parseInt(userId),
        {
          limit: parseInt(limit),
          offset: parseInt(offset),
          entityType,
          action,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        }
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error fetching user actions:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch user actions",
        error: error.message,
      });
    }
  }

  /**
   * Get recent audit logs
   * GET /audit/recent
   */
  async getRecentLogs(req: Request, res: Response) {
    try {
      const {
        limit = "100",
        offset = "0",
        entityType,
        action,
      } = req.query as {
        limit?: string;
        offset?: string;
        entityType?: string;
        action?: AuditAction;
      };

      const result = await auditService.getRecentLogs((req as any).tenantPrisma, {
        limit: parseInt(limit),
        offset: parseInt(offset),
        entityType,
        action,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error fetching recent logs:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch recent logs",
        error: error.message,
      });
    }
  }

  /**
   * Get audit statistics
   * GET /audit/statistics
   */
  async getStatistics(req: Request, res: Response) {
    try {
      const { userId, entityType, startDate, endDate } = req.query as {
        userId?: string;
        entityType?: string;
        startDate?: string;
        endDate?: string;
      };

      const result = await auditService.getStatistics((req as any).tenantPrisma, {
        userId: userId ? parseInt(userId) : undefined,
        entityType,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error fetching audit statistics:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch audit statistics",
        error: error.message,
      });
    }
  }

  /**
   * Get my audit logs (current authenticated user)
   * GET /audit/me
   */
  async getMyAuditLogs(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      if (!user || !user.id) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const {
        limit = "50",
        offset = "0",
        entityType,
        action,
        startDate,
        endDate,
      } = req.query as {
        limit?: string;
        offset?: string;
        entityType?: string;
        action?: AuditAction;
        startDate?: string;
        endDate?: string;
      };

      const result = await auditService.getUserActions((req as any).tenantPrisma, user.id, {
        limit: parseInt(limit),
        offset: parseInt(offset),
        entityType,
        action,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error fetching my audit logs:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch my audit logs",
        error: error.message,
      });
    }
  }
}

export default new AuditController();
