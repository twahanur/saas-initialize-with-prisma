import { Request, Response } from "express";
import { logError } from "../../utils/logger";
import {
  sendBadRequest,
  sendConflict,
  sendCreated,
  sendError,
  sendNotFound,
  sendSuccess,
} from "../../utils/sendResponse";
import { SettingsService } from "./settings.service";

const settingsService = new SettingsService();

export class SettingsController {
  async createSettings(req: Request, res: Response) {
    try {
      const settings = await settingsService.createSettings((req as any).tenantPrisma, req.body);
      sendCreated(res, "Settings created successfully", settings);
    } catch (error: any) {
      logError(error, { context: "creating-settings", body: req.body });

      if (error.message.includes("already exist")) {
        return sendConflict(res, error.message);
      }

      sendError(res, "Failed to create settings. Please try again.");
    }
  }

  async getSettings(req: Request, res: Response) {
    try {
      const settings = await settingsService.getSettings((req as any).tenantPrisma);
      sendSuccess(res, "Settings retrieved successfully", settings);
    } catch (error: any) {
      logError(error, { context: "getting-settings" });

      if (error.message === "Settings not found") {
        return sendNotFound(res, "Settings not found");
      }

      sendError(res, "Failed to retrieve settings. Please try again.");
    }
  }

  async getLogoUrl(req: Request, res: Response) {
    try {
      const logoUrl = await settingsService.getLogoUrl((req as any).tenantPrisma);
      sendSuccess(res, "Logo URL retrieved successfully", { logoUrl });
    } catch (error: any) {
      logError(error, { context: "getting-logo-url" });
      sendError(res, "Failed to retrieve logo URL. Please try again.");
    }
  }

  async getSocialLinks(req: Request, res: Response) {
    try {
      const socialLinks = await settingsService.getSocialLinks((req as any).tenantPrisma);
      sendSuccess(res, "Social links retrieved successfully", socialLinks);
    } catch (error: any) {
      logError(error, { context: "getting-social-links" });
      sendError(res, "Failed to retrieve social links. Please try again.");
    }
  }

  async getContactInfo(req: Request, res: Response) {
    try {
      const contactInfo = await settingsService.getContactInfo((req as any).tenantPrisma);
      sendSuccess(res, "Contact info retrieved successfully", contactInfo);
    } catch (error: any) {
      logError(error, { context: "getting-contact-info" });
      sendError(res, "Failed to retrieve contact info. Please try again.");
    }
  }

  async updateSettings(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return sendBadRequest(res, "Invalid settings ID format");
      }

      const updated = await settingsService.updateSettings((req as any).tenantPrisma, id, req.body);
      sendSuccess(res, "Settings updated successfully", updated);
    } catch (error: any) {
      logError(error, {
        context: "updating-settings",
        params: req.params,
        body: req.body,
      });

      if (error.message === "Settings not found") {
        return sendNotFound(res, "Settings not found");
      }

      sendError(res, "Failed to update settings. Please try again.");
    }
  }
}
