/**
 * Super Admin Middleware
 * 
 * Validates that the authenticated user is a super admin
 * Super admins have access to manage all system resources
 */

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import prisma from '../config/database';
// Import types from the types file
import '../types';

/**
 * Check if user is a super admin
 * Super admin is determined by:
 * 1. User has a role with name 'Super Admin' or 'SUPER_ADMIN'
 * 2. User has the 'super_admin' permission
 */
export const superAdminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;

    if (!user?.id) {
      throw AppError.unauthorized('Authentication required');
    }

    // Check if user has super admin role
    const userWithRoles = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!userWithRoles) {
      throw AppError.unauthorized('User not found');
    }

    // Check for super admin role or permission
    const isSuperAdmin = userWithRoles.roles.some((userRole) => {
      const roleName = userRole.role.name.toLowerCase();
      const hasRole = ['super admin', 'super_admin', 'superadmin', 'system admin'].includes(roleName);
      
      const hasPermission = userRole.role.permissions.some(
        (rp) => rp.permission.key === 'super_admin' || rp.permission.key === 'system:admin'
      );
      
      return hasRole || hasPermission;
    });

    if (!isSuperAdmin) {
      throw AppError.forbidden('Super admin access required');
    }

    req.isSuperAdmin = true;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional super admin check
 * Doesn't block the request but sets the isSuperAdmin flag
 */
export const optionalSuperAdminCheck = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user as { id?: number };

    if (!user?.id) {
      req.isSuperAdmin = false;
      return next();
    }

    const userWithRoles = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    });

    req.isSuperAdmin = userWithRoles?.roles.some((userRole) => {
      const roleName = userRole.role.name.toLowerCase();
      return ['super admin', 'super_admin', 'superadmin', 'system admin'].includes(roleName);
    }) || false;

    next();
  } catch (error) {
    req.isSuperAdmin = false;
    next();
  }
};
