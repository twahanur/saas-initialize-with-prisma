import { PrismaClient } from "../../../node_modules/@prisma/client/tenant";
import { createServiceLogger, logError } from "../../utils/logger";

const logger = createServiceLogger("settings-service");

export class SettingsService {
  // Create Settings (or throw if one already exists)
  async createSettings(prisma: PrismaClient, data: any) {
    try {
      const existingSettings = await prisma.settings.findFirst();
      if (existingSettings) {
        throw new Error("Settings already exist. Please update instead.");
      }

      const settings = await prisma.settings.create({
        data: {
          site_name: data.site_name,
          site_logo_url: data.site_logo_url,
          site_logo_public_id: data.site_logo_public_id,
          site_favicon_url: data.site_favicon_url,
          site_favicon_public_id: data.site_favicon_public_id,
          contact_email: data.contact_email,
          contact_phone: data.contact_phone,
          address: data.address,
          facebook_url: data.facebook_url ?? [],
          twitter_url: data.twitter_url ?? [],
          instagram_url: data.instagram_url ?? [],
          linkedin_url: data.linkedin_url ?? [],
          maintenance_mode: data.maintenance_mode ?? false,
        },
      });

      return settings;
    } catch (error: any) {
      logError(error, { context: "creating-settings", data });
      if (error.message.includes("already exist")) {
        throw new Error(error.message);
      }
      throw new Error("Failed to create settings");
    }
  }

  // Get Settings (there should be only one)
  async getSettings(prisma: PrismaClient) {
    try {
      const settings = await prisma.settings.findFirst();

      if (!settings) {
        throw new Error("Settings not found");
      }

      return settings;
    } catch (error: any) {
      logError(error, { context: "getting-settings" });
      throw new Error("Failed to retrieve settings");
    }
  }

  // Update Settings (update the first or by id)
  async updateSettings(prisma: PrismaClient, id: number, data: any) {
    try {
      const existing = await prisma.settings.findUnique({ where: { id } });

      if (!existing) {
        throw new Error("Settings not found");
      }

      const updated = await prisma.settings.update({
        where: { id },
        data: {
          ...(data.site_name && { site_name: data.site_name }),
          ...(data.site_logo_url !== undefined && {
            site_logo_url: data.site_logo_url,
          }),
          ...(data.site_logo_public_id !== undefined && {
            site_logo_public_id: data.site_logo_public_id,
          }),
          ...(data.site_favicon_url !== undefined && {
            site_favicon_url: data.site_favicon_url,
          }),
          ...(data.site_favicon_public_id !== undefined && {
            site_favicon_public_id: data.site_favicon_public_id,
          }),
          ...(data.contact_email && { contact_email: data.contact_email }),
          ...(data.contact_phone && { contact_phone: data.contact_phone }),
          ...(data.address && { address: data.address }),
          ...(data.facebook_url && { facebook_url: data.facebook_url }),
          ...(data.twitter_url && { twitter_url: data.twitter_url }),
          ...(data.instagram_url && { instagram_url: data.instagram_url }),
          ...(data.linkedin_url && { linkedin_url: data.linkedin_url }),
          ...(data.maintenance_mode !== undefined && {
            maintenance_mode: data.maintenance_mode,
          }),
        },
      });

      return updated;
    } catch (error: any) {
      logError(error, { context: "updating-settings", id, data });
      if (error.message === "Settings not found") {
        throw error;
      }
      throw new Error("Failed to update settings");
    }
  }

  async getLogoUrl(prisma: PrismaClient) {
    try {
      const settings = await this.getSettings(prisma);
      return settings.site_logo_url || null;
    } catch (error: any) {
      logError(error, { context: "getting-logo-url" });
      return null;
    }
  }

  async getSocialLinks(prisma: PrismaClient) {
    try {
      const settings = await this.getSettings(prisma);
      return {
        facebook: settings.facebook_url,
        twitter: settings.twitter_url,
        instagram: settings.instagram_url,
        linkedin: settings.linkedin_url,
      };
    } catch (error: any) {
      logError(error, { context: "getting-social-links" });
      return {
        facebook: [],
        twitter: [],
        instagram: [],
        linkedin: [],
      };
    }
  }

  async getContactInfo(prisma: PrismaClient) {
    try {
      const settings = await this.getSettings(prisma);
      return {
        email: settings.contact_email || null,
        phone: settings.contact_phone || null,
        address: settings.address || null,
      };
    } catch (error: any) {
      logError(error, { context: "getting-contact-info" });
      return {
        email: null,
        phone: null,
        address: null,
      };
    }
  }
}
