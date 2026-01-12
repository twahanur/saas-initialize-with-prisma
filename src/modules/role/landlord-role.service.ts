
import prisma from "../../config/database";
import { AppError } from "../../errors/AppError";
import { Role, Permission } from "../../../node_modules/@prisma/client/landlord";

export class LandlordRoleService {
  /**
   * Create a new role for landlord/system
   */
  async createRole(name: string, description: string, permissionKeys: string[] = []) {
    // Check if role exists
    const existingRole = await prisma.role.findFirst({
      where: {
        name,
        organizationId: null, // Landlord roles have null orgId
      },
    });

    if (existingRole) {
      throw AppError.conflict(`Role '${name}' already exists`);
    }

    // Create role with permissions
    const role = await prisma.$transaction(async (tx) => {
      const newRole = await tx.role.create({
        data: {
          name,
          description,
          organizationId: null,
          isSystemRole: false,
        },
      });

      if (permissionKeys.length > 0) {
        const permissions = await tx.permission.findMany({
          where: {
            key: { in: permissionKeys },
          },
        });

        // Validate all permissions exist
        if (permissions.length !== permissionKeys.length) {
            const foundKeys = permissions.map(p => p.key);
            const missingKeys = permissionKeys.filter(k => !foundKeys.includes(k));
            throw AppError.badRequest(`Permissions not found: ${missingKeys.join(', ')}`);
        }

        await tx.rolePermission.createMany({
          data: permissions.map((p) => ({
            roleId: newRole.id,
            permissionId: p.id,
          })),
        });
      }

      return newRole;
    });

    return this.getRole(role.id);
  }

  /**
   * Get role by ID with permissions
   */
  async getRole(id: number) {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      throw AppError.notFound("Role not found");
    }

    return role;
  }

  /**
   * List all landlord roles
   */
  async listRoles(search?: string) {
    const where: any = {
      organizationId: null, // Only landlord roles
    };

    if (search) {
        where.name = { contains: search, mode: 'insensitive' };
    }

    const roles = await prisma.role.findMany({
      where,
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return roles;
  }

  /**
   * Update role
   */
  async updateRole(id: number, name?: string, description?: string) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw AppError.notFound("Role not found");
    // System roles protection if needed, though mostly handled by `isSystemRole` check if desired
    // if (role.isSystemRole) throw AppError.forbidden("Cannot update system roles");

    return prisma.role.update({
      where: { id },
      data: {
        name,
        description,
      },
    });
  }

  /**
   * Set permissions for a role
   */
  async setPermissions(roleId: number, permissionKeys: string[]) {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw AppError.notFound("Role not found");

    const permissions = await prisma.permission.findMany({
        where: { key: { in: permissionKeys } },
    });
      
    if (permissions.length !== permissionKeys.length) {
        const foundKeys = permissions.map(p => p.key);
        const missingKeys = permissionKeys.filter(k => !foundKeys.includes(k));
        throw AppError.badRequest(`Permissions not found: ${missingKeys.join(', ')}`);
    }

    return prisma.$transaction(async (tx) => {
      // Remove existing permissions
      await tx.rolePermission.deleteMany({
        where: { roleId },
      });

      // Add new permissions
      await tx.rolePermission.createMany({
        data: permissions.map((p) => ({
          roleId,
          permissionId: p.id,
        })),
      });

      return tx.role.findUnique({
        where: { id: roleId },
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      });
    });
  }

  /**
   * Delete role
   */
  async deleteRole(id: number) {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true } },
      },
    });

    if (!role) throw AppError.notFound("Role not found");
    if (role.isSystemRole) throw AppError.forbidden("Cannot delete system role");
    if (role._count.users > 0) throw AppError.conflict("Cannot delete role assigned to users");

    await prisma.role.delete({ where: { id } });
    return { message: "Role deleted successfully" };
  }

  /**
   * List all available permissions
   */
  async listPermissions() {
    return prisma.permission.findMany({
        orderBy: { key: 'asc' }
    });
  }
}

export const landlordRoleService = new LandlordRoleService();
