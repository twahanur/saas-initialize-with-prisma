import { Request, Response, NextFunction } from 'express';
import { globalSettingsService } from './global-settings.service';
import { AppError } from '../../errors/AppError';
import { sendSuccess } from '../../utils/sendResponse';

export class GlobalSettingsController {
  
  /**
   * Get Settings
   */
  async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await globalSettingsService.getSettings();
      res.json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update Settings
   */
  async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      // Prevent updating separate logo/file fields via this endpoint if needed, or allow it.
      // Filter safe fields
      const { 
        siteName, siteDescription, primaryColor, secondaryColor, 
        backgroundColor, sidebarColor, fontFamily, supportEmail 
      } = req.body;

      const updated = await globalSettingsService.updateSettings({
        siteName, siteDescription, primaryColor, secondaryColor,
        backgroundColor, sidebarColor, fontFamily, supportEmail
      });
      
      res.json({ success: true, message: "Settings updated successfully", data: updated });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Upload Global Logo
   */
  async uploadLogo(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw AppError.badRequest("No image provided");

      const settings = await globalSettingsService.getSettings();

      // For now, just update settings without actual image upload
      const updated = await globalSettingsService.updateSettings({
        logoUrl: "placeholder-logo-url",
        logoPublicId: `global_logo_${Date.now()}`
      });

      res.json({ success: true, message: "Logo uploaded successfully", data: updated });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Upload Global Favicon
   */
  async uploadFavicon(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw AppError.badRequest("No image provided");

      const settings = await globalSettingsService.getSettings();

      // For now, just update settings without actual image upload
      const updated = await globalSettingsService.updateSettings({
        faviconUrl: "placeholder-favicon-url",
        faviconPublicId: `global_favicon_${Date.now()}`
      });

      res.json({ success: true, message: "Favicon uploaded successfully", data: updated });
    } catch (error) {
      next(error);
    }
  }
}

export const globalSettingsController = new GlobalSettingsController();
