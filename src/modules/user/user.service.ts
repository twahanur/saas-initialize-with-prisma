import { PrismaClient } from "../../../node_modules/@prisma/client/tenant";
import { logError, createServiceLogger } from "../../utils/logger";
import bcrypt from "bcryptjs";
const logger = createServiceLogger("userService-service");
import {
  emailExistsValidation,
  phoneExistsValidation,
} from "./user.validation";
import { PaginationParams, PaginationMeta } from "../../types";
import auditService, { AuditContext } from "../audit/audit.service";

// const prisma = new PrismaClient(); // Removed global instance

export class UserService {
  // Get all users without any roles (supports filters and pagination)
  // Get all users without any roles (supports filters and pagination)
  async getUsersWithoutRoles(
    prisma: PrismaClient,
    filters?: {
      email?: string;
      name?: string;
      userId?: string;
      phone?: string;
      status?: string;
      is_active?: boolean;
      email_verified?: boolean;
      search?: string;
    },
    paginationParams: PaginationParams = {},
  ): Promise<{ users: any[]; pagination: PaginationMeta }> {
    const where: any = {
      // Users with no roles
      roles: {
        none: {},
      },
    };

    // Apply specific field filters
    if (filters?.email) {
      where.email = { contains: filters.email, mode: "insensitive" };
    }

    if (filters?.name) {
      where.name = { contains: filters.name, mode: "insensitive" };
    }

    if (filters?.userId) {
      where.userId = { contains: filters.userId, mode: "insensitive" };
    }

    if (filters?.phone) {
      where.phone = { contains: filters.phone, mode: "insensitive" };
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.is_active !== undefined) {
      where.is_active = filters.is_active;
    }

    if (filters?.email_verified !== undefined) {
      where.email_verified = filters.email_verified;
    }

    // General search across multiple fields
    if (filters?.search) {
      where.OR = [
        { userId: { contains: filters.search, mode: "insensitive" } },
        { name: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
        { phone: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    // Default pagination values
    const page = paginationParams.page || 1;
    const limit = paginationParams.limit || 10;
    const sortBy = paginationParams.sortBy || "created_at";
    const sort = paginationParams.sort || "desc";

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Validate sortBy field against allowed fields
    const allowedSortFields = [
      "id",
      "userId",
      "name",
      "email",
      "phone",
      "status",
      "is_active",
      "email_verified",
      "created_at",
      "updated_at",
      "last_login",
    ];

    const validSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "created_at";

    // Get total count for pagination metadata
    const totalCount = await prisma.user.count({ where });

    // Get paginated users
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        userId: true,
        name: true,
        email: true,
        phone: true,
        is_active: true,
        email_verified: true,
        phone_verified: true,
        status: true,
        avatar_secure_url: true,
        created_at: true,
        updated_at: true,
        last_login: true,
      },
      orderBy: {
        [validSortBy]: sort,
      },
      skip,
      take: limit,
    });

    const totalPages = Math.ceil(totalCount / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    const pagination: PaginationMeta = {
      page,
      limit,
      total: totalCount,
      totalPages,
      hasNext,
      hasPrev,
    };

    return { users, pagination };
  }

  // Get all agents not assigned to any team (supports filters and pagination)
  // Get all agents not assigned to any team (supports filters and pagination)
  async getUnassignedAgents(
    prisma: PrismaClient,
    filters?: {
      is_active?: boolean;
      search?: string;
      status?: string;
    },
    paginationParams: PaginationParams = {},
  ): Promise<{ users: any[]; pagination: PaginationMeta }> {
    // Preload assigned agent IDs (agents currently in any team)
    const assignedAgentIds = await prisma.teamMember.findMany({
      select: { agentId: true },
    });
    const assignedIds = assignedAgentIds.map((tm) => tm.agentId);

    const where: any = {
      // Must be agents
      roles: {
        some: {
          role: { name: "Agent" },
        },
      },
      // Must NOT be in any team
      id: { notIn: assignedIds.length ? assignedIds : [-1] },
    };

    if (filters?.is_active !== undefined) {
      where.is_active = filters.is_active;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.search) {
      where.OR = [
        { userId: { contains: filters.search, mode: "insensitive" } },
        { name: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
        { phone: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    // Default pagination values
    const page = paginationParams.page || 1;
    const limit = paginationParams.limit || 10;
    const sortBy = paginationParams.sortBy || "created_at";
    const sort = paginationParams.sort || "desc";

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Validate sortBy field against allowed fields
    const allowedSortFields = [
      "id",
      "name",
      "email",
      "phone",
      "status",
      "is_active",
      "created_at",
      "updated_at",
      "last_login",
    ];

    const validSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "created_at";

    // Get total count for pagination metadata
    const totalCount = await prisma.user.count({ where });

    // Get paginated users
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        userId: true,
        name: true,
        email: true,
        phone: true,
        is_active: true,
        status: true,
        created_at: true,
        updated_at: true,
        last_login: true,
      },
      orderBy: {
        [validSortBy]: sort,
      },
      skip,
      take: limit,
    });

    const totalPages = Math.ceil(totalCount / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    const pagination: PaginationMeta = {
      page,
      limit,
      total: totalCount,
      totalPages,
      hasNext,
      hasPrev,
    };

    return { users, pagination };
  }
  // Generate custom user ID like OPT-000001
  // Generate custom user ID like OPT-000001
  private async generateUserId(prisma: PrismaClient): Promise<string> {
    const lastUser = await prisma.user.findFirst({
      orderBy: { id: "desc" },
      select: { id: true },
    });

    const nextNumber = (lastUser?.id || 0) + 1;
    return `OPT-${nextNumber.toString().padStart(6, "0")}`;
  }

  async createUser(prisma: PrismaClient, data: any, auditContext?: AuditContext) {
    // Check if email already exists
    const emailExists = await emailExistsValidation(prisma, data.email);
    if (!emailExists) {
      throw new Error("A user with this email address already exists");
    }

    // Check if phone already exists
    const phoneExists = await phoneExistsValidation(prisma, data.phone);
    if (!phoneExists) {
      throw new Error("A user with this phone number already exists");
    }

    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const userId = await this.generateUserId(prisma);

      const user = await prisma.user.create({
        data: {
          ...data,
          userId,
          password: hashedPassword,
          organizationId: 0, // Placeholder
        },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
          is_active: true,
          created_at: true,
          updated_at: true,
        },
      });

      // Log the creation (without password) - deferred to background
      if (auditContext) {
        const { password: _, ...userWithoutPassword } = data;
        await auditService.logCreate(prisma, {
          entityType: "User",
          entityId: user.userId,
          action: "CREATE" as any,
          newData: { ...userWithoutPassword, userId: user.userId },
          context: auditContext,
        });
      }

      return user;
    } catch (error: any) {
      // Handle Prisma unique constraint errors
      if (error.code === "P2002") {
        const field = error.meta?.target?.[0];
        if (field === "email") {
          throw new Error("A user with this email address already exists");
        } else if (field === "phone") {
          throw new Error("A user with this phone number already exists");
        }
        throw new Error("A user with this information already exists");
      }
      throw error;
    }
  }

  async getUsers(
    prisma: PrismaClient,
    filters?: {
      role?: string;
      is_active?: boolean;
      search?: string;
      status?: string;
    },
    paginationParams: PaginationParams = {},
  ): Promise<{ users: any[]; pagination: PaginationMeta }> {
    try {
      const where: any = {};

      // Filter by role name using the UserRole relation
      if (filters?.role) {
        where.roles = {
          some: {
            role: {
              name: filters.role,
            },
          },
        };
      }

      if (filters?.is_active !== undefined) {
        where.is_active = filters.is_active;
      }

      if (filters?.status) {
        where.status = filters.status;
      }

      if (filters?.search) {
        where.OR = [
          { userId: { contains: filters.search, mode: "insensitive" } },
          { name: { contains: filters.search, mode: "insensitive" } },
          { email: { contains: filters.search, mode: "insensitive" } },
          { phone: { contains: filters.search, mode: "insensitive" } },
        ];
      }

      // Default pagination values
      const page = paginationParams.page || 1;
      const limit = paginationParams.limit || 10;
      const sortBy = paginationParams.sortBy || "created_at";
      const sort = paginationParams.sort || "desc";

      // Calculate skip value for pagination
      const skip = (page - 1) * limit;

      // Validate sortBy field to prevent SQL injection
      const allowedSortFields = [
        "id",
        "name",
        "email",
        "phone",
        "roles",
        "status",
        "is_active",
        "created_at",
        "updated_at",
        "last_login",
      ];

      const validSortBy = allowedSortFields.includes(sortBy)
        ? sortBy
        : "created_at";

      // Get total count for pagination metadata
      const totalCount = await prisma.user.count({ where });

      // Get paginated users
      const users = await prisma.user.findMany({
        where,
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
          status: true,
          is_active: true,
          email_verified: true,
          phone_verified: true,
          avatar_secure_url: true,
          created_at: true,
          updated_at: true,
          last_login: true,
        },
        orderBy: {
          [validSortBy]: sort,
        },
        skip,
        take: limit,
      });

      // Calculate pagination metadata using PaginationMeta structure
      const totalPages = Math.ceil(totalCount / limit);
      const hasNext = page < totalPages;
      const hasPrev = page > 1;

      const pagination: PaginationMeta = {
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNext,
        hasPrev,
      };

      return {
        users,
        pagination,
      };
    } catch (error) {
      logError(error as Error, { context: "Error in getUsers service:" });
      throw new Error("Failed to retrieve users");
    }
  }

  async getProfile(prisma: PrismaClient, userId: number) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        userId: true,
        name: true,
        email: true,
        phone: true,
        avatar_public_id: true,
        avatar_secure_url: true,
        addresses: true,
        roles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
        created_at: true,
        last_login: true,
      },
    });
    const orders = await prisma.order.findMany({
      where: { agentId: userId },
    });
    const recentActivities = await prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        entityType: true,
        entityId: true,
        action: true,
        changedFields: true,
        endpoint: true,
        method: true,
        createdAt: true,
      },
    });

    // Get team leader information if user is an agent
    const teamMembership = await prisma.teamMember.findFirst({
      where: { agentId: userId },
      select: {
        leaderId: true,
        leader: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatar_secure_url: true,
          },
        },
        assignedAt: true,
      },
    });

    return {
      ...user,
      orders,
      recentActivities,
      teamLeader: teamMembership?.leaderId || null,
      teamAssignedAt: teamMembership?.assignedAt || null,
    };
  }

  async getUserById(prisma: PrismaClient, id: number) {
    if (!id || id <= 0) {
      throw new Error("Invalid user ID provided");
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
          is_active: true,
          avatar_public_id: true,
          avatar_secure_url: true,
          created_at: true,
          updated_at: true,
          last_login: true,
        },
      });

      if (!user) {
        throw new Error("User not found");
      }

      return user;
    } catch (error: any) {
      if (error.message === "User not found") {
        throw error;
      }
      throw new Error("Failed to retrieve user");
    }
  }

  async getUserByUserId(prisma: PrismaClient, userId: string) {
    if (!userId) {
      throw new Error("Invalid user ID provided");
    }

    try {
      const user = await prisma.user.findFirst({
        where: { userId },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
          is_active: true,
          avatar_public_id: true,
          avatar_secure_url: true,
          created_at: true,
          updated_at: true,
          last_login: true,
        },
      });

      if (!user) {
        throw new Error("User not found");
      }

      return user;
    } catch (error: any) {
      if (error.message === "User not found") {
        throw error;
      }
      throw new Error("Failed to retrieve user");
    }
  }

  async updateUser(prisma: PrismaClient, id: number, data: any, auditContext?: AuditContext) {
    if (!id || id <= 0) {
      throw new Error("Invalid user ID provided");
    }

    // Check if user exists and get previous data for audit
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new Error("User not found");
    }

    // Check email uniqueness if email is being updated
    if (data.email && data.email !== existingUser.email) {
      const emailExists = await emailExistsValidation(prisma, data.email, id);
      if (!emailExists) {
        throw new Error("A user with this email address already exists");
      }
    }

    // Check phone uniqueness if phone is being updated
    if (data.phone && data.phone !== existingUser.phone) {
      const phoneExists = await phoneExistsValidation(prisma, data.phone, id);
      if (!phoneExists) {
        throw new Error("A user with this phone number already exists");
      }
    }

    try {
      // Hash password if provided
      if (data.password) {
        data.password = await bcrypt.hash(data.password, 10);
      }

      const user = await prisma.user.update({
        where: { id },
        data: {
          ...data,
          updated_at: new Date(),
        },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
          is_active: true,
          created_at: true,
          updated_at: true,
        },
      });

      // Log the update (without sensitive fields) - deferred to background
      if (auditContext) {
        const { password: _p1, ...prevWithoutPassword } = existingUser as any;
        const { password: _p2, ...newWithoutPassword } = data;
        await auditService.logUpdate(prisma, {
          entityType: "User",
          entityId: user.userId,
          action: "UPDATE" as any,
          previousData: prevWithoutPassword,
          newData: newWithoutPassword,
          context: auditContext,
        });
      }

      return user;
    } catch (error: any) {
      // Handle Prisma unique constraint errors
      if (error.code === "P2002") {
        const field = error.meta?.target?.[0];
        if (field === "email") {
          throw new Error("A user with this email address already exists");
        } else if (field === "phone") {
          throw new Error("A user with this phone number already exists");
        }
        throw new Error("A user with this information already exists");
      }
      throw new Error("Failed to update user");
    }
  }

  async deleteUser(prisma: PrismaClient, id: number, auditContext?: AuditContext) {
    if (!id || id <= 0) {
      throw new Error("Invalid user ID provided");
    }

    try {
      // Check if user exists and get full data for audit
      const existingUser = await prisma.user.findUnique({
        where: { id },
        include: {
          roles: {
            include: {
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      if (!existingUser) {
        throw new Error("User not found");
      }

      // Prevent deletion of admin users (optional business rule)
      if (
        existingUser.roles.some(
          (userRole) =>
            userRole.role.name === "Admin" || userRole.role.name === "Owner",
        )
      ) {
        throw new Error("Admin users cannot be deleted");
      }

      await prisma.user.delete({
        where: { id },
      });

      // Log the deletion (without password) - deferred to background
      if (auditContext) {
        const { password: _, ...userWithoutPassword } = existingUser as any;
        await auditService.logDelete(prisma, {
          entityType: "User",
          entityId: existingUser.userId,
          action: "DELETE" as any,
          previousData: userWithoutPassword,
          context: auditContext,
        });
      }

      return { message: "User deleted successfully" };
    } catch (error: any) {
      if (
        error.message === "User not found" ||
        error.message === "Admin users cannot be deleted"
      ) {
        throw error;
      }

      // Handle foreign key constraint errors
      if (error.code === "P2003") {
        throw new Error("Cannot delete user as they have associated records");
      }

      throw new Error("Failed to delete user");
    }
  }

  async checkUserExists(prisma: PrismaClient, id: number): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true },
      });
      return !!user;
    } catch (error) {
      return false;
    }
  }

  async updateUserAvatar(
    prisma: PrismaClient,
    userId: number,
    avatarUrl: string,
    avatarPublicId: string,
  ) {
    if (!userId || userId <= 0) {
      throw new Error("Invalid user ID provided");
    }

    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          avatar_secure_url: avatarUrl,
          avatar_public_id: avatarPublicId,
          updated_at: new Date(),
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          roles: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
          is_active: true,
          avatar_secure_url: true,
          avatar_public_id: true,
          created_at: true,
          updated_at: true,
        },
      });
      return user;
    } catch (error) {
      throw new Error("Failed to update user avatar");
    }
  }
}
