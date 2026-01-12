
import { Request, Response } from "express";
import { landlordRoleService } from "./landlord-role.service";
import { sendSuccess, sendCreated } from "../../utils/sendResponse";
import { AppError } from "../../errors/AppError";

export class LandlordRoleController {
  // Create Role
  async createRole(req: Request, res: Response) {
    const { name, description, permissionKeys } = req.body;
    
    if (!name) throw AppError.badRequest("Role name is required");

    const role = await landlordRoleService.createRole(name, description, permissionKeys);
    sendCreated(res, "Role created successfully", role);
  }

  // Get All Roles
  async listRoles(req: Request, res: Response) {
    const { search } = req.query;
    const roles = await landlordRoleService.listRoles(search as string);
    sendSuccess(res, "Roles retrieved successfully", roles);
  }

  // Get Single Role
  async getRole(req: Request, res: Response) {
    const roleId = parseInt(req.params.id);
    const role = await landlordRoleService.getRole(roleId);
    sendSuccess(res, "Role retrieved successfully", role);
  }

  // Update Role
  async updateRole(req: Request, res: Response) {
    const roleId = parseInt(req.params.id);
    const { name, description } = req.body;
    
    const role = await landlordRoleService.updateRole(roleId, name, description);
    sendSuccess(res, "Role updated successfully", role);
  }

  // Set Permissions
  async setPermissions(req: Request, res: Response) {
    const roleId = parseInt(req.params.id);
    const { permissionKeys } = req.body;

    if (!Array.isArray(permissionKeys)) {
        throw AppError.badRequest("permissionKeys must be an array of strings");
    }

    const role = await landlordRoleService.setPermissions(roleId, permissionKeys);
    sendSuccess(res, "Permissions updated successfully", role);
  }

  // Delete Role
  async deleteRole(req: Request, res: Response) {
    const roleId = parseInt(req.params.id);
    await landlordRoleService.deleteRole(roleId);
    sendSuccess(res, "Role deleted successfully");
  }

  // List Permissions
  async listPermissions(req: Request, res: Response) {
    const permissions = await landlordRoleService.listPermissions();
    sendSuccess(res, "Permissions retrieved successfully", permissions);
  }
}

export const landlordRoleController = new LandlordRoleController();
