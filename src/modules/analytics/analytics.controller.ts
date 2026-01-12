import { Request, Response, NextFunction } from 'express';
import { analyticsService } from './analytics.service';
import { AppError } from '../../errors/AppError';

export class AnalyticsController {
  
  async getOverviewStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await analyticsService.getOverviewStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }

  async getGrowthStats(req: Request, res: Response, next: NextFunction) {
    try {
      const { period } = req.query;
      const validPeriod = period === '60d' || period === '90d' ? period : '30d';
      
      const stats = await analyticsService.getGrowthStats(validPeriod as '30d' | '60d' | '90d');
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }

  async getRevenueStats(req: Request, res: Response, next: NextFunction) {
    try {
      const { groupBy } = req.query;
      const validGroupBy = groupBy === 'plan' ? 'plan' : 'month';

      const stats = await analyticsService.getRevenueReport(validGroupBy as 'plan' | 'month');
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
