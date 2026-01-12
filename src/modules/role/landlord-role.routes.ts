
import { Router } from "express";
import { landlordRoleController } from "./landlord-role.controller";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { superAdminMiddleware } from "../../middlewares/superAdminMiddleware";

const router = Router();

// Apply auth and super admin checks
router.use(authMiddleware);
router.use(superAdminMiddleware);

router.post("/", landlordRoleController.createRole);
router.get("/", landlordRoleController.listRoles);
router.get("/permissions", landlordRoleController.listPermissions); // Must be before /:id
router.get("/:id", landlordRoleController.getRole);
router.put("/:id", landlordRoleController.updateRole);
router.delete("/:id", landlordRoleController.deleteRole);
router.post("/:id/permissions", landlordRoleController.setPermissions);

export default router;
