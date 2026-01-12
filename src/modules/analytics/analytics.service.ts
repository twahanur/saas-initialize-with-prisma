import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';

export class AnalyticsService {
  /**
   * Get Global Overview Statistics
   * - Total Organizations
   * - Active Subscriptions
   * - MRR (Monthly Recurring Revenue)
   * - Churn Rate (Percentage of cancelled/suspended orgs vs total)
   */
  async getOverviewStats() {
    const totalOrganizations = await prisma.organization.count();
    const activeSubscriptions = await prisma.organization.count({
      where: {
        isActive: true,
        planId: { not: null }
      }
    });

    // Calculate MRR: Sum of monthly price of all active subscriptions
    // For Yearly plans, divide by 12.
    // This is an estimation based on current active plans, not historical payments.
    const activeOrgs = await prisma.organization.findMany({
      where: {
        isActive: true,
        planId: { not: null }
      },
      include: {
        plan: true
      }
    });

    let mrr = 0;
    activeOrgs.forEach(org => {
      if (org.plan) {
        // Assuming we don't store "billing cycle" on the org directly in a simple way for this calculation, 
        // or we assume standard monthly pricing. 
        // A more accurate way would be checking the last PaymentLog for the cycle.
        // For MVP, lets use the plan's monthly price.
        mrr += Number(org.plan.priceMonthly);
      }
    });

    // Churn Rate: (Cancelled / Total) * 100
    // Defining "Churned" as cancelled or suspended.
    const churnedOrgs = await prisma.organization.count({
      where: {
        OR: [
            { isActive: false },
            { isSuspended: true }
        ]
      }
    });
    
    const churnRate = totalOrganizations > 0 
      ? (churnedOrgs / totalOrganizations) * 100 
      : 0;

    return {
      totalOrganizations,
      activeSubscriptions,
      mrr: Number(mrr.toFixed(2)),
      churnRate: Number(churnRate.toFixed(2))
    };
  }

  /**
   * Get Growth Statistics (New Signups)
   */
  async getGrowthStats(period: '30d' | '60d' | '90d' = '30d') {
    const days = parseInt(period.replace('d', ''));
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const signups = await prisma.organization.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: startDate
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Aggregate by day
    const dailyMap = new Map<string, number>();
    signups.forEach(s => {
      const dateKey = s.createdAt.toISOString().split('T')[0];
      dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1);
    });

    // Fill missing days
    const result = [];
    for (let d = 0; d <= days; d++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + d);
      const dateKey = date.toISOString().split('T')[0];
      result.push({
        date: dateKey,
        count: dailyMap.get(dateKey) || 0
      });
    }

    return result;
  }

  /**
   * Get Revenue Reports
   */
  async getRevenueReport(groupBy: 'plan' | 'month' = 'month') {
    if (groupBy === 'plan') {
      // Revenue by Plan
      const payments = await prisma.paymentLog.groupBy({
        by: ['planId'],
        where: { status: 'PAID' },
        _sum: {
          amount: true
        }
      });

      // Need to fetch plan names
      const plans = await prisma.subscriptionPlan.findMany();
      const planMap = new Map(plans.map(p => [p.id, p.name]));

      return payments.map(p => ({
        planId: p.planId,
        planName: planMap.get(p.planId) || 'Unknown Plan',
        totalRevenue: Number(p._sum.amount) || 0
      }));
    } else {
      // Revenue over time (Monthly)
      // Prisma doesn't natively support Date truncation in groupBy for SQLite/Postgres uniformly without raw query.
      // For simplicity/safety, we fetch logs and aggregate in code for this scale, or use raw query if performance needed.
      // Fetching all PAID logs for aggregation.
      const payments = await prisma.paymentLog.findMany({
        where: { status: 'PAID' },
        select: { amount: true, createdAt: true }
      });

      const monthlyMap = new Map<string, number>();
      payments.forEach(p => {
        const monthKey = p.createdAt.toISOString().slice(0, 7); // YYYY-MM
        monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + Number(p.amount));
      });

      return Array.from(monthlyMap.entries())
        .map(([month, amount]) => ({ month, amount: Number(amount.toFixed(2)) }))
        .sort((a, b) => a.month.localeCompare(b.month)); // Oldest first
    }
  }
}

export const analyticsService = new AnalyticsService();
