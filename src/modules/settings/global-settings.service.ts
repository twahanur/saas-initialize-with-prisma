import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';

export class GlobalSettingsService {
  /**
   * Get global settings (Singleton)
   * Creates default if not exists
   */
  async getSettings() {
    let settings = await prisma.globalSettings.findFirst();

    if (!settings) {
      settings = await prisma.globalSettings.create({
        data: {
          siteName: 'Optilux CRM',
          primaryColor: '#3b82f6',
        }
      });
    }

    return settings;
  }

  /**
   * Update global settings
   */
  async updateSettings(data: any) {
    const settings = await this.getSettings();
    
    return prisma.globalSettings.update({
      where: { id: settings.id },
      data: {
        ...data,
        updatedAt: new Date()
      }
    });
  }
}

export const globalSettingsService = new GlobalSettingsService();
