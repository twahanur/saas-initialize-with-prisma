
import { Router } from "express";
import { landlordUserController } from "./landlord-user.controller";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { superAdminMiddleware } from "../../middlewares/superAdminMiddleware";

const router = Router();

// Apply auth and super admin checks
router.use(authMiddleware);
router.use(superAdminMiddleware);

router.post("/", landlordUserController.create);
router.get("/", landlordUserController.list);

export default router;
