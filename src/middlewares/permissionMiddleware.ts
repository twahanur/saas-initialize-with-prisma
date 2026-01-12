import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';

// Middleware factory that requires a specific permission key
export const requirePermission = (permissionKey: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) return res.status(401).json({ message: "Not authenticated" });

    // comment
    // If permissions were hydrated on auth, use them
    if (user.permissions && Array.isArray(user.permissions)) {
      if (user.permissions.includes(permissionKey)) return next();
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    try {
      // Fallback: query permissions for the user from DB
      const perms = await prisma.permission.findMany({
        where: {
          roles: {
            some: {
              role: {
                users: {
                  some: { userId: user.id },
                },
              },
            },
          },
        },
        select: { key: true },
      });
      const keys = perms.map((p) => p.key);
      if (keys.includes(permissionKey) || keys.includes('super_admin') || keys.includes('system:admin')) return next();
      return res.status(403).json({ message: "Insufficient permissions" });
    } catch (err) {
      return res.status(500).json({ message: "Error checking permissions" });
    }
  };
};

// Middleware factory that requires a specific permission key OR admin role
export const requirePermissionOrAdmin = (permissionKey: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) return res.status(401).json({ message: 'Not authenticated' });

    // Check if user has ADMIN role
    if (user.roles && Array.isArray(user.roles)) {
      if (user.roles.includes("Admin") || user.roles.includes("Owner"))
        return next();
    }

    // If not admin, check for specific permission
    if (user.permissions && Array.isArray(user.permissions)) {
      if (user.permissions.includes(permissionKey)) return next();
      return res.status(403).json({ message: 'Insufficient permissions. Admin role or specific permission required.' });
    }

    try {
      // Fallback: query permissions for the user from DB
      const perms = await prisma.permission.findMany({
        where: {
          roles: {
            some: {
              role: {
                users: {
                  some: { userId: user.id },
                },
              },
            },
          },
        },
        select: { key: true },
      });
      const keys = perms.map(p => p.key);
      if (keys.includes(permissionKey) || keys.includes('super_admin') || keys.includes('system:admin')) return next();
      return res.status(403).json({ message: 'Insufficient permissions. Admin role or specific permission required.' });
    } catch (err) {
      return res.status(500).json({ message: 'Error checking permissions' });
    }
  };
};
