import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { requirePermission } from "../../middlewares/permissionMiddleware";
import {
  validateBody,
  validateParams,
} from "../../validations/validation.middleware";
import { SettingsController } from "./settings.controller";
import { settingsSchema, updateSettingsSchema } from "./settings.validation";

const router = Router();
const settingsController = new SettingsController();

// POST: Create settings (Admin only)
router.post(
  "/",
  authMiddleware,
  requirePermission("settings.create"),
  validateBody(settingsSchema),
  settingsController.createSettings
);

// PATCH: Update settings by ID (Admin)

router.patch(
  "/:id",
  authMiddleware,
  requirePermission("settings.update"),
  validateParams(z.object({ id: z.string().regex(/^\d+$/) })),
  validateBody(updateSettingsSchema),
  settingsController.updateSettings
);

// GET: Get settings (View)
router.get(
  "/",
  //   authMiddleware,
  //   requirePermission("settings.view"),
  settingsController.getSettings
);

router.get(
  "/logo-url",
  //   authMiddleware,
  //   requirePermission("settings.view"),
  settingsController.getLogoUrl
);
router.get(
  "/social-links",
  authMiddleware,
  //   requirePermission("settings.view"),
  settingsController.getSocialLinks
);
router.get(
  "/contact-info",
  //   authMiddleware,
  //   requirePermission("settings.view"),
  settingsController.getContactInfo
);

export default router;
