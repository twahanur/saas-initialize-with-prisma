import { Request, Response, NextFunction } from "express";
import prisma from "../config/database"; // Landlord client
import { TenantConnectionManager } from "../providers/DatabaseProvider";

export const tenantMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // 1. Identify Tenant
    // Strategy: Header > Query Param > User Context
    let tenantSlug = req.headers["x-tenant-slug"] as string;
    
    if (!tenantSlug && req.query.slug) {
      tenantSlug = req.query.slug as string;
    }

    // If user is logged in (and middleware is placed after auth), use their org
    if (!tenantSlug && (req as any).user?.organizationId) {
      const orgId = (req as any).user.organizationId;
      const org = await prisma.organization.findUnique({
        where: { id: orgId },
        select: { slug: true },
      });
      if (org) {
        tenantSlug = org.slug;
      }
    }

    if (!tenantSlug) {
      // If no tenant context found, and route requires it, it might fail later.
      // For now, we just proceed (maybe it's a public route or admin route).
      return next();
    }

    // 2. Get Tenant Client
    const tenantManager = TenantConnectionManager.getInstance();
    const tenantClient = await tenantManager.getTenantClient(tenantSlug);

    // 3. Attach to Request
    (req as any).tenantPrisma = tenantClient;
    (req as any).tenantSlug = tenantSlug;

    next();
  } catch (error) {
    console.error("Tenant middleware error:", error);
    res.status(500).json({ success: false, message: "Failed to connect to tenant database" });
  }
};