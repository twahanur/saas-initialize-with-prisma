import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { requirePermission } from "../middlewares/permissionMiddleware";
import groupController from "./group.controller";

const router = Router();

// ==================== GROUP CRUD ====================

// Create a new group
router.post(
  "/",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.createGroup,
);

// Get all groups for the leader
router.get(
  "/",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.getGroups,
);

// Get a single group with details
router.get(
  "/:groupId",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.getGroup,
);

// Update group
router.put(
  "/:groupId",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.updateGroup,
);

// Delete group
router.delete(
  "/:groupId",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.deleteGroup,
);

// ==================== GROUP LEADER MANAGEMENT ====================

// Set group leader
router.post(
  "/:groupId/leader",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.setGroupLeader,
);

// Remove group leader
router.delete(
  "/:groupId/leader",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.removeGroupLeader,
);

// ==================== GROUP MEMBER MANAGEMENT ====================

// Get unassigned agents (not in any group)
router.get(
  "/agents/unassigned",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.getUnassignedAgents,
);

// Add agents to group
router.post(
  "/:groupId/agents",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.addAgentsToGroup,
);

// Remove agents from group
router.delete(
  "/:groupId/agents",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.removeAgentsFromGroup,
);

// ==================== GROUP CUSTOMER ASSIGNMENT ====================

// Auto-distribute customers to all groups
router.post(
  "/customers/auto-distribute",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.autoDistributeToGroups,
);

// Assign customers to group
router.post(
  "/:groupId/customers",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.assignCustomersToGroup,
);

// Remove customers from group
router.delete(
  "/:groupId/customers",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.removeCustomersFromGroup,
);

// Get customers assigned to a group
router.get(
  "/:groupId/customers",
  authMiddleware,
  requirePermission("allocations.distribute"),
  groupController.getGroupCustomers,
);

export default router;
