import { Router } from "express";
import auditController from "./audit.controller";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { requirePermission } from "../../middlewares/permissionMiddleware";

const router = Router();

// All audit routes require authentication
router.use(authMiddleware);

// Get my audit logs (any authenticated user can see their own)
router.get("/me", auditController.getMyAuditLogs);

// Admin-only routes (require audit.view permission)
router.get(
  "/recent",
  requirePermission("audit.view"),
  auditController.getRecentLogs
);

router.get(
  "/statistics",
  requirePermission("audit.view"),
  auditController.getStatistics
);

router.get(
  "/user/:userId",
  requirePermission("audit.view"),
  auditController.getUserActions
);

router.get(
  "/entity/:entityType/:entityId",
  requirePermission("audit.view"),
  auditController.getEntityHistory
);

export default router;
