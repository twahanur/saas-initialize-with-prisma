import { Request, Response } from "express";
import allocationService from "./allocation.service";
import groupController from "./group.controller";
import { sendBadRequest, sendError, sendSuccess } from "../utils/sendResponse";

export class AllocationController {
  // Admin: assign customers to a leader (creates new dataset and revokes old)
  async assignToLeader(req: Request, res: Response) {
    try {
      const adminId = (req as any).user?.id;
      if (!adminId) return sendBadRequest(res, "Authenticated admin required");
      const { leaderId, customerIds, startDate, endDate } = req.body || {};
      if (!leaderId || !Array.isArray(customerIds))
        return sendBadRequest(res, "leaderId and customerIds are required");
      const batch = await allocationService.createLeaderBatch(
        (req as any).tenantPrisma,
        adminId,
        Number(leaderId),
        customerIds.map(Number),
        (req as any).organizationId,
        {
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        },
      );
      return sendSuccess(res, "Dataset assigned to leader", batch, 201);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to assign dataset to leader",
      );
    }
  }

  // Leader: distribute customers to an agent
  async distributeToAgent(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const { agentId, customerIds } = req.body || {};
      if (!agentId || !Array.isArray(customerIds))
        return sendBadRequest(res, "agentId and customerIds are required");
      const result = await allocationService.distributeToAgent(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(agentId),
        customerIds.map(Number),
        (req as any).organizationId,
      );
      return sendSuccess(res, "Customers assigned to agent", result);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to distribute customers");
    }
  }

  // Leader: auto-distribute customers evenly to all agents in team
  async autoDistributeToTeam(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const result = await allocationService.autoDistributeToTeam(
        (req as any).tenantPrisma,
        Number(leaderId),
      );
      return sendSuccess(res, result.message, result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to auto-distribute customers",
      );
    }
  }

  // Leader: reports for own active dataset
  async getMyTeamReport(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      const report = await allocationService.getLeaderReport((req as any).tenantPrisma, Number(leaderId));
      return sendSuccess(res, "Leader report", report);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get leader report");
    }
  }

  // Admin: report for any leader
  async getTeamReportByLeader(req: Request, res: Response) {
    try {
      const leaderId = Number(req.query.leaderId);
      if (!leaderId) return sendBadRequest(res, "leaderId is required");
      const report = await allocationService.getLeaderReport((req as any).tenantPrisma, leaderId);
      return sendSuccess(res, "Team report", report);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get team report");
    }
  }

  // Leader: get own assigned customers
  async getMyAssignedCustomers(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const result = await allocationService.getLeaderAssignedCustomers(
        (req as any).tenantPrisma,
        Number(leaderId),
      );
      return sendSuccess(res, "Leader assigned customers", result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to get assigned customers",
      );
    }
  }

  // Leader: get customers not yet assigned to any agent
  async getMyUnassignedCustomers(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const result = await allocationService.getLeaderUnassignedCustomers(
        (req as any).tenantPrisma,
        Number(leaderId),
      );
      return sendSuccess(res, "Customers waiting for agent assignment", result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to get unassigned customers",
      );
    }
  }

  // Agent: get own assigned customers
  async getMyAgentCustomers(req: Request, res: Response) {
    try {
      const agentId = (req as any).user?.id;
      if (!agentId) return sendBadRequest(res, "Authenticated agent required");
      const batchId = req.query.batchId ? Number(req.query.batchId) : undefined;
      const result = await allocationService.getAgentAssignedCustomers(
        (req as any).tenantPrisma,
        Number(agentId),
        batchId,
      );
      return sendSuccess(res, "Agent assigned customers", result);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to get assigned customers",
      );
    }
  }

  // Agent: get pending customers awaiting approval
  async getMyPendingCustomers(req: Request, res: Response) {
    try {
      const agentId = (req as any).user?.id;
      if (!agentId) return sendBadRequest(res, "Authenticated agent required");
      const batchId = req.query.batchId ? Number(req.query.batchId) : undefined;
      const result = await allocationService.getAgentPendingAssignments(
        (req as any).tenantPrisma,
        Number(agentId),
        batchId,
      );
      return sendSuccess(res, "Pending customers retrieved", result);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get pending customers");
    }
  }

  // Agent: accept all pending assignments (batch-level acceptance)
  async acceptMyPendingBatch(req: Request, res: Response) {
    try {
      const agentId = (req as any).user?.id;
      if (!agentId) return sendBadRequest(res, "Authenticated agent required");
      const result = await allocationService.acceptAgentBatch((req as any).tenantPrisma, Number(agentId));
      return sendSuccess(res, result.message, result);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to accept pending batch");
    }
  }

  // Agent: reject all pending assignments (batch-level rejection)
  async rejectMyPendingBatch(req: Request, res: Response) {
    try {
      const agentId = (req as any).user?.id;
      if (!agentId) return sendBadRequest(res, "Authenticated agent required");
      const result = await allocationService.rejectAgentBatch((req as any).tenantPrisma, Number(agentId));
      return sendSuccess(res, result.message, result);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to reject pending batch");
    }
  }

  // Leader: get in-progress batches
  async getInProgressBatches(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const batches = await allocationService.getInProgressBatches(
        (req as any).tenantPrisma,
        Number(leaderId),
      );
      return sendSuccess(res, "In-progress batches retrieved", batches);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to get in-progress batches",
      );
    }
  }
  // Leader: accept in-progress batch
  async acceptBatch(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const { batchId } = req.body || {};
      if (!batchId) return sendBadRequest(res, "batchId is required");
      const result = await allocationService.acceptBatch(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(batchId),
        (req as any).organizationId,
      );
      return sendSuccess(res, result.message, result.batch);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to accept batch");
    }
  }

  // Leader: reject in-progress batch
  async rejectBatch(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");
      const { batchId } = req.body || {};
      if (!batchId) return sendBadRequest(res, "batchId is required");
      const result = await allocationService.rejectBatch(
        (req as any).tenantPrisma,
        Number(leaderId),
        Number(batchId),
      );
      return sendSuccess(res, result.message);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to reject batch");
    }
  }

  // ==================== TEAM MANAGEMENT ====================

  // Admin: Assign agent to team leader
  async assignAgentToTeam(req: Request, res: Response) {
    try {
      const adminId = (req as any).user?.id;
      if (!adminId) return sendBadRequest(res, "Authenticated admin required");
      const { leaderId, agentId } = req.body || {};
      if (!leaderId || !agentId)
        return sendBadRequest(res, "leaderId and agentId are required");
      const result = await allocationService.assignAgentToTeam(
        (req as any).tenantPrisma,
        Number(adminId),
        Number(leaderId),
        Number(agentId),
        (req as any).organizationId,
      );
      return sendSuccess(res, result.message, result.teamMember);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to assign agent to team");
    }
  }

  // Admin: Assign multiple agents to team leader at once
  async assignAgentsToTeam(req: Request, res: Response) {
    try {
      const adminId = (req as any).user?.id;
      if (!adminId) return sendBadRequest(res, "Authenticated admin required");
      const { leaderId, agentIds } = req.body || {};
      if (!leaderId || !Array.isArray(agentIds) || agentIds.length === 0)
        return sendBadRequest(
          res,
          "leaderId and agentIds (array) are required",
        );
      const result = await allocationService.assignAgentsToTeam(
        (req as any).tenantPrisma,
        Number(adminId),
        Number(leaderId),
        agentIds.map(Number),
        (req as any).organizationId,
      );
      return sendSuccess(res, result.message, {
        assigned: result.assigned,
        skipped: result.skipped,
        totalAssigned: result.totalAssigned,
        totalSkipped: result.totalSkipped,
      });
    } catch (error: any) {
      return sendError(res, error.message || "Failed to assign agents to team");
    }
  }

  // Admin: Remove agent from team
  async removeAgentFromTeam(req: Request, res: Response) {
    try {
      const { agentId } = req.body || {};
      if (!agentId) return sendBadRequest(res, "agentId is required");
      const result = await allocationService.removeAgentFromTeam(
        (req as any).tenantPrisma,
        Number(agentId),
      );
      return sendSuccess(res, result.message);
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to remove agent from team",
      );
    }
  }

  // Leader or Admin: Get team members
  async getTeamMembers(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const leaderId = req.query.leaderId ? Number(req.query.leaderId) : userId;

      // If not admin and trying to view another leader's team, deny
      const isAdmin = (req as any).user?.permissions?.includes(
        "allocations.reports.view",
      );
      if (!isAdmin && leaderId !== userId) {
        return sendError(res, "You can only view your own team members", 403);
      }

      const result = await allocationService.getTeamMembers((req as any).tenantPrisma, Number(leaderId));
      return sendSuccess(res, "Team members retrieved", result);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get team members");
    }
  }

  // Admin: Get all teams
  async getAllTeams(req: Request, res: Response) {
    try {
      const teams = await allocationService.getAllTeams((req as any).tenantPrisma);
      return sendSuccess(res, "All teams retrieved", teams);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to get all teams");
    }
  }

  // Admin: assign daily target for a team (leader)
  async assignTeamTarget(req: Request, res: Response) {
    try {
      const adminId = (req as any).user?.id;
      const organizationId = (req as any).user?.organizationId;
      if (!adminId) return sendBadRequest(res, "Authenticated admin required");
      const { leaderId, date, totalTarget } = req.body || {};

      if (!leaderId || totalTarget === undefined)
        return sendBadRequest(res, "leaderId and totalTarget are required");

      // If date is not provided, default to today's date (local)
      const now = new Date();
      const targetDate = date
        ? new Date(date as string)
        : new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const result = await allocationService.assignTeamTarget(
        (req as any).tenantPrisma,
        Number(organizationId),
        Number(adminId),
        Number(leaderId),
        targetDate,
        Number(totalTarget),
      );

      return sendSuccess(res, "Team target assigned", result, 201);
    } catch (error: any) {
      return sendError(res, error.message || "Failed to assign team target");
    }
  }

  // Leader: get customers who were contacted but not converted (for reassignment)
  async getContactedNotConverted(req: Request, res: Response) {
    try {
      const leaderId = (req as any).user?.id;
      if (!leaderId)
        return sendBadRequest(res, "Authenticated team leader required");

      const agentId = req.query.agentId ? Number(req.query.agentId) : undefined;
      const excludeAssigned = req.query.excludeAssigned === "true";
      const limit = req.query.limit ? Number(req.query.limit) : undefined;

      const result = await allocationService.getContactedNotConvertedCustomers(
        (req as any).tenantPrisma,
        Number(leaderId),
        { agentId, excludeAssigned, limit },
      );

      return sendSuccess(
        res,
        "Customers contacted but not converted retrieved",
        result,
      );
    } catch (error: any) {
      return sendError(
        res,
        error.message || "Failed to get contacted-not-converted customers",
      );
    }
  }
}

export default new AllocationController();
