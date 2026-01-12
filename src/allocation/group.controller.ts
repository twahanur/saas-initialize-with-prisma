import { Request, Response } from "express";
import { groupService } from "./group.service";
import {
  sendSuccess,
  sendError,
  sendBadRequest,
} from "../utils/sendResponse";

export class GroupController {
  // ==================== GROUP CRUD ====================

  // Create a new group
  async createGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      const organizationId = (req as any).organizationId;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { name, description } = req.body || {};
      if (!name) return sendBadRequest(res, "Group name is required");

      const result = await groupService.createGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        name,
        description,
        organizationId,
      );
      return sendSuccess(res, result.message, result.group, 201);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to create group");
    }
  }

  // Get all groups for the leader
  async getGroups(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      const organizationId = (req as any).organizationId;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const groups = await groupService.getGroups((req as any).tenantPrisma, Number(leaderId));
      return sendSuccess(res, "Groups retrieved", groups);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get groups");
    }
  }

  // Get a single group with details
  async getGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      const organizationId = (req as any).organizationId;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      if (!groupId) return sendBadRequest(res, "groupId is required");

      const group = await groupService.getGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        organizationId,
      );
      return sendSuccess(res, "Group retrieved", group);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get group");
    }
  }

  // Update group
  async updateGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      const { name, description } = req.body || {};

      if (!groupId) return sendBadRequest(res, "groupId is required");

      const result = await groupService.updateGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        { name, description },
      );
      return sendSuccess(res, result.message, result.group);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to update group");
    }
  }

  // Delete group
  async deleteGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      if (!groupId) return sendBadRequest(res, "groupId is required");

      const result = await groupService.deleteGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
      );
      return sendSuccess(res, result.message);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to delete group");
    }
  }

  // ==================== GROUP LEADER MANAGEMENT ====================

  // Set group leader
  async setGroupLeader(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      const { agentId } = req.body || {};

      if (!groupId || !agentId)
        return sendBadRequest(res, "groupId and agentId are required");

      const result = await groupService.setGroupLeader(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        Number(agentId),
      );
      return sendSuccess(res, result.message, result.group);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to set group leader");
    }
  }

  // Remove group leader
  async removeGroupLeader(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      if (!groupId) return sendBadRequest(res, "groupId is required");

      const result = await groupService.removeGroupLeader(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
      );
      return sendSuccess(res, result.message);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to remove group leader");
    }
  }

  // ==================== GROUP MEMBER MANAGEMENT ====================

  // Add agents to group
  async addAgentsToGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      const { agentIds } = req.body || {};

      if (!groupId || !Array.isArray(agentIds) || agentIds.length === 0)
        return sendBadRequest(res, "groupId and agentIds (array) are required");

      const result = await groupService.addAgentsToGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        agentIds.map(Number),
      );
      return sendSuccess(res, result.message, result.addedAgents);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to add agents to group");
    }
  }

  // Remove agents from group
  async removeAgentsFromGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      const { agentIds } = req.body || {};

      if (!groupId || !Array.isArray(agentIds) || agentIds.length === 0)
        return sendBadRequest(res, "groupId and agentIds (array) are required");

      const result = await groupService.removeAgentsFromGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        agentIds.map(Number),
      );
      return sendSuccess(res, result.message);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to remove agents from group",
      );
    }
  }

  // Get unassigned agents (not in any group)
  async getUnassignedAgents(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const agents = await groupService.getUnassignedAgents((req as any).tenantPrisma, Number(leaderId));
      return sendSuccess(res, "Unassigned agents retrieved", agents);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get unassigned agents");
    }
  }

  // ==================== GROUP CUSTOMER ASSIGNMENT ====================

  // Assign customers to group
  async assignCustomersToGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      const { customerIds } = req.body || {};

      if (!groupId || !Array.isArray(customerIds) || customerIds.length === 0)
        return sendBadRequest(
          res,
          "groupId and customerIds (array) are required",
        );

      const result = await groupService.assignCustomersToGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        customerIds.map(Number),
      );
      return sendSuccess(res, result.message, result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to assign customers to group",
      );
    }
  }

  // Remove customers from group
  async removeCustomersFromGroup(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      const { customerIds } = req.body || {};

      if (!groupId || !Array.isArray(customerIds) || customerIds.length === 0)
        return sendBadRequest(
          res,
          "groupId and customerIds (array) are required",
        );

      const result = await groupService.removeCustomersFromGroup(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
        customerIds.map(Number),
      );
      return sendSuccess(res, result.message, result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to remove customers from group",
      );
    }
  }

  // Get customers assigned to a group
  async getGroupCustomers(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const { groupId } = req.params;
      if (!groupId) return sendBadRequest(res, "groupId is required");

      const result = await groupService.getGroupCustomers(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(groupId),
      );
      return sendSuccess(res, "Group customers retrieved", result);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get group customers");
    }
  }

  // Auto-distribute customers to groups
  async autoDistributeToGroups(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const result = await groupService.autoDistributeToGroups((req as any).tenantPrisma, Number(leaderId));
      return sendSuccess(res, result.message, result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to auto-distribute customers",
      );
    }
  }
}

export const groupController = new GroupController();
export default groupController;
