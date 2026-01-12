import { PrismaClient } from "../../../node_modules/@prisma/client/tenant";
import { cacheService } from "../../services/cache.service";

// Cache keys and TTLs
const CACHE_KEYS = {
  ALL_ROLES: (tenantSlug: string) => `roles:${tenantSlug}:all`,
  ROLE: (tenantSlug: string, id: number) => `role:${tenantSlug}:${id}`,
  ALL_PERMISSIONS: (tenantSlug: string) => `permissions:${tenantSlug}:all`,
  PERMISSIONS_GROUPED: (tenantSlug: string) => `permissions:${tenantSlug}:grouped`,
};
const CACHE_TTL = 900; // 15 minutes - roles/permissions rarely change

export class RoleService {
  // List all roles with their permissions
  async listRoles(prisma: PrismaClient, tenantSlug: string) {
    const cached = await cacheService.get<any[]>(CACHE_KEYS.ALL_ROLES(tenantSlug));
    if (cached) return cached;

    const roles = await prisma.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
        users: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    await cacheService.set(CACHE_KEYS.ALL_ROLES(tenantSlug), roles, CACHE_TTL);
    return roles;
  }

  // Get single role by ID
  async getRole(prisma: PrismaClient, tenantSlug: string, id: number) {
    const cacheKey = CACHE_KEYS.ROLE(tenantSlug, id);
    const cached = await cacheService.get<any>(cacheKey);
    if (cached) return cached;

    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
        users: {
          select: {
            user: {
              select: {
                id: true,
                userId: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (role) {
      await cacheService.set(cacheKey, role, CACHE_TTL);
    }
    return role;
  }

  // Get all available permissions
  async listPermissions(prisma: PrismaClient, tenantSlug: string) {
    const cached = await cacheService.get<any[]>(CACHE_KEYS.ALL_PERMISSIONS(tenantSlug));
    if (cached) return cached;

    const permissions = await prisma.permission.findMany({
      orderBy: {
        key: "asc",
      },
    });

    await cacheService.set(CACHE_KEYS.ALL_PERMISSIONS(tenantSlug), permissions, CACHE_TTL);
    return permissions;
  }

  // Get permissions grouped by resource
  async listPermissionsGrouped(prisma: PrismaClient, tenantSlug: string) {
    const cached = await cacheService.get<any>(CACHE_KEYS.PERMISSIONS_GROUPED(tenantSlug));
    if (cached) return cached;

    const permissions = await prisma.permission.findMany({
      orderBy: {
        key: "asc",
      },
    });

    // Group permissions by resource (e.g., "users", "products", etc.)
    const grouped: Record<string, any[]> = {};
    permissions.forEach((perm) => {
      const [resource] = perm.key.split(".");
      if (!grouped[resource]) {
        grouped[resource] = [];
      }
      grouped[resource].push(perm);
    });

    await cacheService.set(CACHE_KEYS.PERMISSIONS_GROUPED(tenantSlug), grouped, CACHE_TTL);
    return grouped;
  }

  // Create a new role with permissions
  async createRole(
    prisma: PrismaClient,
    tenantSlug: string,
    name: string,
    description: string,
    permissionKeys: string[] = [],
  ) {
    const role = await prisma.role.create({
      data: {
        name,
        description: description || `${name} role`,
        organizationId: 0 // Placeholder
      },
    });

    for (const key of permissionKeys) {
      const perm = await prisma.permission.findUnique({ where: { key } });
      if (perm) {
        await prisma.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId: perm.id,
          },
        });
      }
    }

    // Invalidate cache
    await cacheService.del(CACHE_KEYS.ALL_ROLES(tenantSlug));

    return this.getRole(prisma, tenantSlug, role.id);
  }

  // Update role permissions
  async updateRolePermissions(prisma: PrismaClient, tenantSlug: string, roleId: number, permissionKeys: string[]) {
    // Remove all existing permissions for this role
    await prisma.rolePermission.deleteMany({ where: { roleId } });

    // Add new permissions
    for (const key of permissionKeys) {
      const perm = await prisma.permission.findUnique({ where: { key } });
      if (perm) {
        await prisma.rolePermission.create({
          data: {
            roleId,
            permissionId: perm.id,
          },
        });
      }
    }

    // Invalidate cache
    await cacheService.del(CACHE_KEYS.ROLE(tenantSlug, roleId));
    await cacheService.del(CACHE_KEYS.ALL_ROLES(tenantSlug));

    return this.getRole(prisma, tenantSlug, roleId);
  }

  // Assign role to user
  async assignRoleToUser(prisma: PrismaClient, roleId: number, userId: number) {
    // Check if role exists
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      throw new Error("Role not found");
    }

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error("User not found");
    }

    return prisma.userRole.upsert({
      where: {
        userId_roleId: { userId, roleId },
      },
      update: {},
      create: { userId, roleId },
    });
  }

  // Remove role from user
  async removeRoleFromUser(prisma: PrismaClient, roleId: number, userId: number) {
    const result = await prisma.userRole.deleteMany({
      where: {
        roleId,
        userId,
      },
    });

    if (result.count === 0) {
      throw new Error("User does not have this role");
    }

    return result;
  }

  // Get user's roles
  async getUserRoles(prisma: PrismaClient, userId: number) {
    return prisma.userRole.findMany({
      where: { userId },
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
    });
  }

  // Delete a role (only if no users have it)
  async deleteRole(prisma: PrismaClient, tenantSlug: string, roleId: number) {
    // Check if any users have this role
    const usersWithRole = await prisma.userRole.count({ where: { roleId } });
    if (usersWithRole > 0) {
      throw new Error(
        `Cannot delete role: ${usersWithRole} user(s) still have this role`,
      );
    }

    // Delete role permissions first
    await prisma.rolePermission.deleteMany({ where: { roleId } });

    // Delete the role
    const result = await prisma.role.delete({ where: { id: roleId } });

    // Invalidate cache
    await cacheService.del(CACHE_KEYS.ROLE(tenantSlug, roleId));
    await cacheService.del(CACHE_KEYS.ALL_ROLES(tenantSlug));

    return result;
  }
}

export default new RoleService();
