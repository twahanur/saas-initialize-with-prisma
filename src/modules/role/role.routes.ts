import { Router } from 'express';
import roleController from './role.controller';
import { authMiddleware, adminMiddleware } from '../../middlewares/authMiddleware';
import { permission } from "process";
import { requirePermission } from "../../middlewares/permissionMiddleware";

const router = Router();

// Permission endpoints (available to admins and for frontend to display)
router.get("/permissions", authMiddleware, roleController.listPermissions);
router.get(
  "/permissions/grouped",
  authMiddleware,
  roleController.listPermissionsGrouped,
);

// Role CRUD endpoints
router.get(
  "/",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.listRoles,
);
router.get(
  "/:roleId",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.getRole,
);
router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.createRole,
);
router.patch(
  "/:roleId/permissions",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.updateRolePermissions,
);
// router.delete(
//   "/:roleId",
//   authMiddleware,
//   adminMiddleware,
//   requirePermission("roles.manage"),
//   roleController.deleteRole,
// );

// User-Role assignment endpoints
router.post(
  "/:roleId/assign",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.assignRoleToUser,
);
router.post(
  "/:roleId/remove",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.removeRoleFromUser,
);
router.get(
  "/users/:userId",
  authMiddleware,
  adminMiddleware,
  requirePermission("roles.manage"),
  roleController.getUserRoles,
);

export default router;
