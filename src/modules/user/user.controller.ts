import { Request, Response } from 'express';
// Role is now a database model (dynamic roles). We accept role filter as a string.
import { UserService } from "./user.service";
import { PaginatedResponse, PaginationParams } from "../../types";
import { logError, createServiceLogger } from "../../utils/logger";
import auditService from "../audit/audit.service";
import {
  sendSuccess,
  sendError,
  sendCreated,
  sendBadRequest,
  sendNotFound,
  sendConflict,
  sendForbidden,
  sendPaginatedSuccess,
} from "../../utils/sendResponse";

const userService = new UserService();
const logger = createServiceLogger("user-controller");

export class UserController {
  // Get all users without any roles
  async getUsersWithoutRoles(req: Request, res: Response) {
    try {
      // Extract filters from query parameters
      const filters = {
        email: req.query.email as string,
        name: req.query.name as string,
        userId: req.query.userId as string,
        phone: req.query.phone as string,
        status: req.query.status as string,
        is_active:
          req.query.is_active && typeof req.query.is_active === "string"
            ? req.query.is_active.toLowerCase() === "true"
            : undefined,
        email_verified:
          req.query.email_verified &&
          typeof req.query.email_verified === "string"
            ? req.query.email_verified.toLowerCase() === "true"
            : undefined,
        search: req.query.search as string,
      };

      // Extract pagination parameters
      const paginationParams: PaginationParams = {
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sort: (req.query.sort as "asc" | "desc") || "desc",
        sortBy: (req.query.sortBy as string) || "created_at",
      };

      const page = paginationParams.page || 1;
      const limit = paginationParams.limit || 10;
      if (isNaN(page) || page < 1) {
        return sendBadRequest(
          res,
          "Invalid page number. Must be a positive integer.",
        );
      }
      if (isNaN(limit) || limit < 1 || limit > 100) {
        return sendBadRequest(res, "Invalid limit. Must be between 1 and 100.");
      }

      paginationParams.page = page;
      paginationParams.limit = limit;

      const result = await userService.getUsersWithoutRoles(
        (req as any).tenantPrisma,
        filters,
        paginationParams,
      );

      return sendPaginatedSuccess(
        res,
        "Users without roles retrieved successfully",
        result.users,
        result.pagination,
      );
    } catch (error: any) {
      logError(error as Error, { context: "get-users-without-roles" });
      return sendError(res, "Failed to retrieve users without roles");
    }
  }

  // Get all agents not assigned to any team
  async getUnassignedAgents(req: Request, res: Response) {
    try {
      // Extract filters from query parameters (similar to getUsers, but role is fixed to AGENT)
      const filters = {
        is_active:
          req.query.is_active && typeof req.query.is_active === "string"
            ? req.query.is_active.toLowerCase() === "true"
            : undefined,
        search: req.query.search as string,
        // status: req.query.status as string,
      };
      // Extract pagination parameters
      const paginationParams: PaginationParams = {
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sort: (req.query.sort as "asc" | "desc") || "desc",
        sortBy: (req.query.sortBy as string) || "created_at",
      };

      const page = paginationParams.page || 1;
      const limit = paginationParams.limit || 10;
      if (isNaN(page) || page < 1) {
        return sendBadRequest(
          res,
          "Invalid page number. Must be a positive integer.",
        );
      }
      if (isNaN(limit) || limit < 1 || limit > 100) {
        return sendBadRequest(res, "Invalid limit. Must be between 1 and 100.");
      }

      paginationParams.page = page;
      paginationParams.limit = limit;

      const result = await userService.getUnassignedAgents(
        (req as any).tenantPrisma,
        filters,
        paginationParams,
      );

      return sendPaginatedSuccess(
        res,
        "Unassigned agents retrieved",
        result.users,
        result.pagination,
      );
    } catch (error: any) {
      logError(error as Error, { context: "get-unassigned-agents" });
      return sendError(res, "Failed to retrieve unassigned agents");
    }
  }
  async createUser(req: Request, res: Response) {
    try {
      const auditContext = auditService.extractContext(req);
      const user = await userService.createUser((req as any).tenantPrisma, req.body, auditContext);
      sendCreated(res, "User created successfully", user);
    } catch (error: any) {
      logError(error as Error, { context: "creating-user", body: req.body });

      // Handle specific validation errors
      if (error.message.includes("already exists")) {
        return sendConflict(res, error.message);
      }

      sendError(res, "Failed to create user. Please try again.");
    }
  }

  async getUsers(req: Request, res: Response) {
    try {
      const roleParam = req.query.role;
      // Role is dynamic (stored in DB). Accept role filter as plain string.
      const role = typeof roleParam === "string" ? roleParam : undefined;
      // Extract filters from query parameters
      const filters = {
        role: role,
        is_active:
          req.query.is_active && typeof req.query.is_active === "string"
            ? req.query.is_active.toLowerCase() === "true"
            : undefined,
        search: req.query.search as string,
        // status: req.query.status as
      };
      // Extract pagination parameters
      const paginationParams: PaginationParams = {
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
        sort: (req.query.sort as "asc" | "desc") || "desc",
        sortBy: (req.query.sortBy as string) || "created_at",
      };

      // Set defaults for pagination parameters
      const page = paginationParams.page || 1;
      const limit = paginationParams.limit || 10;

      // Validate pagination parameters
      if (isNaN(page) || page < 1) {
        return sendBadRequest(
          res,
          "Invalid page number. Must be a positive integer.",
        );
      }

      if (isNaN(limit) || limit < 1 || limit > 100) {
        return sendBadRequest(res, "Invalid limit. Must be between 1 and 100.");
      }

      // Update paginationParams with defaults
      paginationParams.page = page;
      paginationParams.limit = limit;

      const result = await userService.getUsers((req as any).tenantPrisma, filters, paginationParams);

      sendPaginatedSuccess(
        res,
        "Users retrieved successfully",
        result.users,
        result.pagination,
      );
    } catch (error: any) {
      logError(error as Error, { context: "getting-users", query: req.query });
      sendError(res, "Failed to retrieve users. Please try again.");
    }
  }

  async profile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const user = await userService.getProfile((req as any).tenantPrisma, userId);
      if (!user) return sendNotFound(res, "User not found");
      sendSuccess(res, "Retrieve user profile successfully", user);
    } catch (error: any) {
      logError(error as Error, {
        context: "get-profile",
        userId: (req as any).user?.id,
      });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      sendError(res, "Server error");
    }
  }

  async getUserById(req: Request, res: Response) {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return sendBadRequest(res, "Invalid user ID format");
      }

      const user = await userService.getUserById((req as any).tenantPrisma, userId);
      sendSuccess(res, "User retrieved successfully", user);
    } catch (error: any) {
      logError(error as Error, {
        context: "getting-user-by-id",
        userId: req.params.id,
      });

      if (error.message === "User not found") {
        return sendNotFound(res, "User not found");
      }

      if (error.message === "Invalid user ID provided") {
        return sendBadRequest(res, "Invalid user ID provided");
      }

      sendError(res, "Failed to retrieve user. Please try again.");
    }
  }

  async getUserByUserId(req: Request, res: Response) {
    try {
      const userId = req.params.userId;

      if (!userId) {
        return sendBadRequest(res, "User ID is required");
      }

      const user = await userService.getUserByUserId((req as any).tenantPrisma, userId);
      sendSuccess(res, "User retrieved successfully", user);
    } catch (error: any) {
      logError(error as Error, {
        context: "getting-user-by-userId",
        userId: req.params.userId,
      });

      if (error.message === "User not found") {
        return sendNotFound(res, "User not found");
      }

      if (error.message === "Invalid user ID provided") {
        return sendBadRequest(res, "Invalid user ID provided");
      }

      sendError(res, "Failed to retrieve user. Please try again.");
    }
  }

  async updateUser(req: Request, res: Response) {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return sendBadRequest(res, "Invalid user ID format");
      }

      const auditContext = auditService.extractContext(req);
      const user = await userService.updateUser((req as any).tenantPrisma, userId, req.body, auditContext);
      sendSuccess(res, "User updated successfully", user);
    } catch (error: any) {
      logError(error as Error, {
        context: "updating-user",
        userId: req.params.id,
        body: req.body,
      });

      if (error.message === "User not found") {
        return sendNotFound(res, "User not found");
      }

      if (error.message.includes("already exists")) {
        return sendConflict(res, error.message);
      }

      if (error.message === "Invalid user ID provided") {
        return sendBadRequest(res, "Invalid user ID provided");
      }

      sendError(res, "Failed to update user. Please try again.");
    }
  }

  async deleteUser(req: Request, res: Response) {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return sendBadRequest(res, "Invalid user ID format");
      }

      const auditContext = auditService.extractContext(req);
      const result = await userService.deleteUser((req as any).tenantPrisma, userId, auditContext);
      sendSuccess(res, result.message);
    } catch (error: any) {
      logError(error as Error, {
        context: "deleting-user",
        userId: req.params.id,
      });

      if (error.message === "User not found") {
        return sendNotFound(res, "User not found");
      }

      if (error.message === "Admin users cannot be deleted") {
        return sendForbidden(res, "Admin users cannot be deleted");
      }

      if (
        error.message === "Cannot delete user as they have associated records"
      ) {
        return sendConflict(
          res,
          "Cannot delete user as they have associated records. Please remove associated data first.",
        );
      }

      if (error.message === "Invalid user ID provided") {
        return sendBadRequest(res, "Invalid user ID provided");
      }

      sendError(res, "Failed to delete user. Please try again.");
    }
  }
}
