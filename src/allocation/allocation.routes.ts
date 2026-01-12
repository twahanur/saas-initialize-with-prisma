import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { requirePermission } from "../middlewares/permissionMiddleware";
import allocationController from "./allocation.controller";
import groupController from "./group.controller";

const router = Router();

// Admin: create dataset and assign customers to leader
router.post(
  "/leader",
  authMiddleware,

  requirePermission("allocations.assign.leader"),
  allocationController.assignToLeader,
);

// Leader: distribute customers to agent
router.post(
  "/leader/distribute",
  authMiddleware,

  requirePermission("allocations.distribute"),
  allocationController.distributeToAgent,
);

// Leader: auto-distribute customers evenly to all agents in team
router.post(
  "/leader/auto-distribute",
  authMiddleware,

  requirePermission("allocations.distribute"),
  allocationController.autoDistributeToTeam,
);

// Leader: view own team report
router.get(
  "/leader/reports",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.getMyTeamReport,
);

// Admin: view any team report by leader
router.get(
  "/admin/reports",
  authMiddleware,

  requirePermission("allocations.reports.view"),
  allocationController.getTeamReportByLeader,
);

// Leader: get own assigned customers
router.get(
  "/leader/customers",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.getMyAssignedCustomers,
);

// Leader: get customers not yet assigned to any agent (waiting for assignment)
router.get(
  "/leader/customers/unassigned",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.getMyUnassignedCustomers,
);

// Leader: get customers contacted but not converted (for reassignment)
router.get(
  "/leader/customers/contacted-not-converted",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.getContactedNotConverted,
);

// Agent: get own assigned customers
router.get(
  "/agent/customers",
  authMiddleware,

  requirePermission("allocations.view.own"),
  allocationController.getMyAgentCustomers,
);

// Agent: get pending customers awaiting approval
router.get(
  "/agent/pending",
  authMiddleware,

  requirePermission("allocations.view.own"),
  allocationController.getMyPendingCustomers,
);

// Agent: accept all pending assignments (batch-level acceptance)
router.post(
  "/agent/accept",
  authMiddleware,

  requirePermission("allocations.view.own"),
  allocationController.acceptMyPendingBatch,
);

// Agent: reject all pending assignments (batch-level rejection)
router.post(
  "/agent/reject",
  authMiddleware,

  requirePermission("allocations.view.own"),
  allocationController.rejectMyPendingBatch,
);

// Leader: get in-progress batches
router.get(
  "/leader/inprogress",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.getInProgressBatches,
);

// Leader: accept in-progress batch
router.post(
  "/leader/accept",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.acceptBatch,
);

// Leader: reject in-progress batch
router.post(
  "/leader/reject",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.rejectBatch,
);

// ==================== TEAM MANAGEMENT ====================

// Admin: Assign agent to team leader
router.post(
  "/admin/team/assign",
  authMiddleware,

  requirePermission("allocations.assign.leader"),
  allocationController.assignAgentToTeam,
);

// Admin: Assign multiple agents to team leader at once
router.post(
  "/admin/team/assign-bulk",
  authMiddleware,

  requirePermission("allocations.assign.leader"),
  allocationController.assignAgentsToTeam,
);

// Admin: Remove agent from team
router.post(
  "/admin/team/remove",
  authMiddleware,

  requirePermission("allocations.assign.leader"),
  allocationController.removeAgentFromTeam,
);

// Admin: Get all teams with members
router.get(
  "/admin/teams",
  authMiddleware,

  requirePermission("allocations.reports.view"),
  allocationController.getAllTeams,
);

// Leader: Get own team members (or admin can view any team)
router.get(
  "/leader/team",
  authMiddleware,

  requirePermission("allocations.reports.view.own"),
  allocationController.getTeamMembers,
);

// Admin: assign daily target for a team (leader)
router.post(
  "/admin/team/target",
  authMiddleware,

  requirePermission("allocations.assign.leader"),
  allocationController.assignTeamTarget,
);

// ==================== GROUP MANAGEMENT ====================

// Create a new group
router.post(
  "/groups",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.createGroup,
);

// Get all groups for the leader
router.get(
  "/groups",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.getGroups,
);

// Get a single group with details
router.get(
  "/groups/:groupId",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.getGroup,
);

// Update group
router.put(
  "/groups/:groupId",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.updateGroup,
);

// Delete group
router.delete(
  "/groups/:groupId",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.deleteGroup,
);

// ==================== GROUP LEADER MANAGEMENT ====================

// Set group leader
router.post(
  "/groups/:groupId/leader",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.setGroupLeader,
);

// Remove group leader
router.delete(
  "/groups/:groupId/leader",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.removeGroupLeader,
);

// ==================== GROUP MEMBER MANAGEMENT ====================

// Get unassigned agents (not in any group)
router.get(
  "/groups/agents/unassigned",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.getUnassignedAgents,
);

// Add agents to group
router.post(
  "/groups/:groupId/agents",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.addAgentsToGroup,
);

// Remove agents from group
router.delete(
  "/groups/:groupId/agents",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.removeAgentsFromGroup,
);

// ==================== GROUP CUSTOMER ASSIGNMENT ====================

// Auto-distribute customers to all groups
router.post(
  "/groups/customers/auto-distribute",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.autoDistributeToGroups,
);

// Assign customers to group
router.post(
  "/groups/:groupId/customers",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.assignCustomersToGroup,
);

// Remove customers from group
router.delete(
  "/groups/:groupId/customers",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.removeCustomersFromGroup,
);

// Get customers assigned to a group
router.get(
  "/groups/:groupId/customers",
  authMiddleware,

  requirePermission("allocations.distribute"),
  groupController.getGroupCustomers,
);

// Leader/Admin: get hourly target achievement report for a team
// (moved to report module)

export default router;
