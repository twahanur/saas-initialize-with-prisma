import { GlobalSettingsService } from '../../../src/modules/settings/global-settings.service';
import prisma from '../../../src/config/database';

// Mock the entire prisma module
jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: {
    globalSettings: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('GlobalSettingsService', () => {
  let service: GlobalSettingsService;
  const mockSettings = {
    id: 1,
    siteName: 'Test CRM',
    primaryColor: '#000000',
    logoUrl: 'http://example.com/logo.png',
    updatedAt: new Date(),
  };

  beforeEach(() => {
    service = new GlobalSettingsService();
    jest.clearAllMocks();
  });

  describe('getSettings', () => {
    it('should return existing settings if found', async () => {
      (prisma.globalSettings.findFirst as jest.Mock).mockResolvedValue(mockSettings);

      const result = await service.getSettings();

      expect(prisma.globalSettings.findFirst).toHaveBeenCalled();
      expect(result).toEqual(mockSettings);
      expect(prisma.globalSettings.create).not.toHaveBeenCalled();
    });

    it('should create and return default settings if none found', async () => {
      (prisma.globalSettings.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.globalSettings.create as jest.Mock).mockResolvedValue({
        ...mockSettings,
        siteName: 'Optilux CRM', // default
        primaryColor: '#3b82f6', // default
      });

      const result = await service.getSettings();

      expect(prisma.globalSettings.findFirst).toHaveBeenCalled();
      expect(prisma.globalSettings.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          siteName: 'Optilux CRM',
          primaryColor: '#3b82f6',
        }),
      });
      expect(result.siteName).toBe('Optilux CRM');
    });
  });

  describe('updateSettings', () => {
    it('should update and return settings', async () => {
      // Mock getSettings to return a "current" settings object first
      (prisma.globalSettings.findFirst as jest.Mock).mockResolvedValue(mockSettings);

      const updateData = { siteName: 'Updated CRM' };
      const updatedSettings = { ...mockSettings, ...updateData };

      (prisma.globalSettings.update as jest.Mock).mockResolvedValue(updatedSettings);

      const result = await service.updateSettings(updateData);

      expect(prisma.globalSettings.findFirst).toHaveBeenCalled(); // getSettings is called internally
      expect(prisma.globalSettings.update).toHaveBeenCalledWith({
        where: { id: mockSettings.id },
        data: expect.objectContaining({
            ...updateData,
            updatedAt: expect.any(Date)
        }),
      });
      expect(result).toEqual(updatedSettings);
    });
  });
});
