import { Request, Response } from 'express';
import roleService from './role.service';
import {
  sendSuccess,
  sendCreated,
  sendError,
  sendBadRequest,
  sendNotFound,
} from "../../utils/sendResponse";

export class RoleController {
  // List all roles with permissions and users
  async listRoles(req: Request, res: Response) {
    try {
      const roles = await roleService.listRoles(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
      );
      return sendSuccess(res, "Roles retrieved successfully", roles);
    } catch (err: any) {
      return sendError(res, err.message || "Failed to list roles");
    }
  }

  // Get single role by ID
  async getRole(req: Request, res: Response) {
    try {
      const roleId = parseInt(req.params.roleId);
      if (isNaN(roleId)) {
        return sendBadRequest(res, "Invalid role ID");
      }

      const role = await roleService.getRole(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
        roleId,
      );
      if (!role) {
        return sendNotFound(res, "Role not found");
      }

      return sendSuccess(res, "Role retrieved successfully", role);
    } catch (err: any) {
      return sendError(res, err.message || "Failed to get role");
    }
  }

  // Get all available permissions (for frontend to display)
  async listPermissions(req: Request, res: Response) {
    try {
      const permissions = await roleService.listPermissions(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
      );
      return sendSuccess(
        res,
        "Permissions retrieved successfully",
        permissions,
      );
    } catch (err: any) {
      return sendError(res, err.message || "Failed to list permissions");
    }
  }

  // Get permissions grouped by resource
  async listPermissionsGrouped(req: Request, res: Response) {
    try {
      const grouped = await roleService.listPermissionsGrouped(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
      );
      return sendSuccess(
        res,
        "Grouped permissions retrieved successfully",
        grouped,
      );
    } catch (err: any) {
      return sendError(
        res,
        err.message || "Failed to list grouped permissions",
      );
    }
  }

  // Create a new role
  async createRole(req: Request, res: Response) {
    try {
      const { name, description, permissions } = req.body;

      if (!name) {
        return sendBadRequest(res, "Role name is required");
      }

      const role = await roleService.createRole(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
        name,
        description,
        permissions || [],
      );
      return sendCreated(res, "Role created successfully", role);
    } catch (err: any) {
      return sendError(res, err.message || "Failed to create role");
    }
  }

  // Update role permissions
  async updateRolePermissions(req: Request, res: Response) {
    try {
      const roleId = parseInt(req.params.roleId);
      const { permissions } = req.body;

      if (isNaN(roleId)) {
        return sendBadRequest(res, "Invalid role ID");
      }

      if (!Array.isArray(permissions)) {
        return sendBadRequest(res, "Permissions must be an array");
      }

      const role = await roleService.updateRolePermissions(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
        roleId,
        permissions,
      );
      return sendSuccess(res, "Role permissions updated successfully", role);
    } catch (err: any) {
      return sendError(res, err.message || "Failed to update role permissions");
    }
  }

  // Assign role to user
  async assignRoleToUser(req: Request, res: Response) {
    try {
      const roleId = parseInt(req.params.roleId);
      const { userId } = req.body;

      if (isNaN(roleId)) {
        return sendBadRequest(res, "Invalid role ID");
      }

      if (!userId) {
        return sendBadRequest(res, "User ID is required");
      }

      await roleService.assignRoleToUser((req as any).tenantPrisma, roleId, Number(userId));
      return sendSuccess(res, "Role assigned to user successfully");
    } catch (err: any) {
      if (
        err.message === "Role not found" ||
        err.message === "User not found"
      ) {
        return sendNotFound(res, err.message);
      }
      return sendError(res, err.message || "Failed to assign role to user");
    }
  }

  // Remove role from user
  async removeRoleFromUser(req: Request, res: Response) {
    try {
      const roleId = parseInt(req.params.roleId);
      const { userId } = req.body;

      if (isNaN(roleId)) {
        return sendBadRequest(res, "Invalid role ID");
      }

      if (!userId) {
        return sendBadRequest(res, "User ID is required");
      }

      await roleService.removeRoleFromUser((req as any).tenantPrisma, roleId, Number(userId));
      return sendSuccess(res, "Role removed from user successfully");
    } catch (err: any) {
      if (err.message === "User does not have this role") {
        return sendNotFound(res, err.message);
      }
      return sendError(res, err.message || "Failed to remove role from user");
    }
  }

  // Get user's roles
  async getUserRoles(req: Request, res: Response) {
    try {
      const userId = parseInt(req.params.userId);

      if (isNaN(userId)) {
        return sendBadRequest(res, "Invalid user ID");
      }

      const roles = await roleService.getUserRoles((req as any).tenantPrisma, userId);
      return sendSuccess(res, "User roles retrieved successfully", roles);
    } catch (err: any) {
      return sendError(res, err.message || "Failed to get user roles");
    }
  }

  // Delete a role
  async deleteRole(req: Request, res: Response) {
    try {
      const roleId = parseInt(req.params.roleId);

      if (isNaN(roleId)) {
        return sendBadRequest(res, "Invalid role ID");
      }

      await roleService.deleteRole(
        (req as any).tenantPrisma,
        (req as any).tenantSlug,
        roleId,
      );
      return sendSuccess(res, "Role deleted successfully");
    } catch (err: any) {
      if (err.message.includes("Cannot delete role")) {
        return sendBadRequest(res, err.message);
      }
      return sendError(res, err.message || "Failed to delete role");
    }
  }
}

export default new RoleController();
