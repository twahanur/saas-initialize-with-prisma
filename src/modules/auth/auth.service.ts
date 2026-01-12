
import { logError, createServiceLogger } from '../../utils/logger';
import { PrismaClient as TenantPrismaClient, UserStatus } from "../../../node_modules/@prisma/client/tenant";
import { PrismaClient as LandlordPrismaClient } from "../../../node_modules/@prisma/client/landlord";
import { TenantConnectionManager } from "../../providers/DatabaseProvider";
const logger = createServiceLogger('authService-service');
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { EmailService } from '../../services/emailService';
import { emailExistsValidation, phoneExistsValidation } from '../user/user.validation';

const emailService = new EmailService();

export class AuthService {
  async signup(prisma: TenantPrismaClient, data: any) {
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

      // Generate custom userId
      const lastUser = await prisma.user.findFirst({
        where: {
          userId: {
            startsWith: "OPT-",
          },
        },
        orderBy: {
          userId: "desc",
        },
        select: {
          userId: true,
        },
      });

      let userId = "OPT-000001";
      if (lastUser && lastUser.userId) {
        const lastNumber = parseInt(lastUser.userId.split("-")[1]);
        const newNumber = lastNumber + 1;
        userId = `OPT-${newNumber.toString().padStart(6, "0")}`;
      }

      // Generate verification token for email verification
      const verificationToken = crypto.randomBytes(32).toString("base64url");
      const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

      const user = await prisma.user.create({
        data: {
          organizationId: 1, // Default organization for new users
          userId: userId,
          name: data.name,
          email: data.email,
          phone: data.phone,
          password: hashedPassword,
          verification_token: verificationToken,
          verification_expires: verificationExpires,
          email_verified: false,
          is_approved: false, // Requires admin approval
          organizationId: 0, // Placeholder for tenant database
        },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          is_active: true,
          email_verified: true,
          is_approved: true,
          created_at: true,
        },
      });

      // Send verification email
      try {
        console.log("Sending verification email...");
        emailService.sendEmailVerificationEmail(user.email, verificationToken);
      } catch (emailError) {
        logError(emailError as Error, {
          context: "Failed to send verification email:",
        });
        // Don't fail signup if email fails, but log it
      }

      // Notify all admins about new user registration
      try {
        await this.notifyAdminsAboutNewUser(prisma, user);
      } catch (notifyError) {
        logError(notifyError as Error, {
          context: "Failed to notify admins about new user:",
        });
        // Don't fail signup if notification fails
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

  async login(
    landlordPrisma: LandlordPrismaClient,
    email: string,
    password: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    userData: any;
  } | null> {
    // In multi-tenant system, email is unique per organization
    // Use findFirst to get the first user with matching email from landlord DB
    const landlordUser = await landlordPrisma.user.findFirst({
      where: { email },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
            isSuspended: true,
          },
        },
      },
    });
    if (!landlordUser || !landlordUser.password || !landlordUser.organization) {
      return null;
    }

    // Check if user's organization is active
    if (
      landlordUser.organization &&
      (!landlordUser.organization.isActive || landlordUser.organization.isSuspended)
    ) {
      throw new Error(
        landlordUser.organization.isSuspended
          ? "Your organization has been suspended. Please contact support."
          : "Your organization is not active. Please contact support.",
      );
    }

    // Get tenant-specific Prisma client to check tenant-specific user fields
    const tenantManager = TenantConnectionManager.getInstance();
    const tenantPrisma = await tenantManager.getTenantClient(landlordUser.organization.slug);

    // Get tenant-specific user data
    const tenantUser = await tenantPrisma.user.findFirst({
      where: { email },
      select: {
        id: true,
        status: true,
        email_verified: true,
        is_approved: true,
      },
    });

    if (!tenantUser) {
      return null;
    }

    // Check user status (from tenant DB)
    if (tenantUser.status === UserStatus.SUSPENDED) {
      throw new Error(
        "Your account has been suspended. Please contact support.",
      );
    }

    if (tenantUser.status === UserStatus.DISABLED) {
      throw new Error(
        "Your account has been disabled. Please contact support.",
      );
    }

    if (tenantUser.status === UserStatus.INACTIVE) {
      throw new Error(
        "Your account is inactive. Please contact support to reactivate.",
      );
    }

    // Check if email is verified (from tenant DB)
    if (!tenantUser.email_verified) {
      throw new Error("Please verify your email address before logging in");
    }

    // Check if user is approved by admin (from tenant DB)
    if (!tenantUser.is_approved) {
      throw new Error(
        "Your account is pending admin approval. You will be notified via email once approved.",
      );
    }

    const isMatch = await bcrypt.compare(password, landlordUser.password);
    if (!isMatch) {
      return null;
    }

    // Update last_login timestamp in tenant DB
    await tenantPrisma.user.update({
      where: { email: landlordUser.email },
      data: { last_login: new Date() },
    });

    // Generate access token (7 days)
    const accessToken = jwt.sign(
      { userId: tenantUser.id, tenantSlug: landlordUser.organization.slug },
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" },
    );

    // Generate refresh token (30 days)
    const refreshToken = crypto.randomBytes(40).toString("base64url");
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days from now

    // Save refresh token in tenant database
    await tenantPrisma.refreshToken.create({
      data: {
        token: refreshToken,
        user_id: tenantUser.id,
        expires_at: expiresAt,
      },
    });

    const userData = await this.getUserProfile(tenantPrisma, tenantUser.id);

    return { accessToken, refreshToken, userData };
  }

  async refreshAccessToken(
    prisma: TenantPrismaClient,
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string } | null> {
    // Find the refresh token and check if it's valid
    const tokenDoc = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!tokenDoc || tokenDoc.is_revoked || tokenDoc.expires_at < new Date()) {
      return null;
    }

    // Generate new access token
    const accessToken = jwt.sign(
      { userId: tokenDoc.user.id },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" },
    );

    // Generate new refresh token
    const newRefreshToken = crypto.randomBytes(40).toString("base64url");
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days from now

    // Revoke old refresh token and create new one
    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: tokenDoc.id },
        data: { is_revoked: true },
      }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          user_id: tokenDoc.user.id,
          expires_at: expiresAt,
        },
      }),
    ]);

    return { accessToken, refreshToken: newRefreshToken };
  }

  async revokeRefreshToken(prisma: TenantPrismaClient, token: string): Promise<boolean> {
    try {
      await prisma.refreshToken.updateMany({
        where: { token },
        data: { is_revoked: true },
      });
      return true;
    } catch (error) {
      logError(error as Error, { context: "Error revoking refresh token:" });
      return false;
    }
  }

  /**
   * Generate and save password reset token
   */
  async generatePasswordResetToken(prisma: TenantPrismaClient, email: string): Promise<boolean> {
    try {
      const user = await prisma.user.findFirst({ where: { email } });
      console.log({ user, email });
      if (!user) {
        return false;
      }

      // Generate a secure random token
      const resetToken = crypto.randomBytes(32).toString("base64url");
      const resetTokenExpires = new Date(Date.now() + 3600000); // 1 hour from now

      // Save token and expiration to user record
      await prisma.user.update({
        where: { id: user.id },
        data: {
          reset_token: resetToken,
          reset_token_expires: resetTokenExpires,
        },
      });

      // Send password reset email
      // const success = await emailService.sendPasswordResetEmail(user.email, resetToken);
      const success = true;
      emailService.sendPasswordResetEmail(user.email, resetToken);
      console.log({ success });
      if (!success) {
        logError(new Error("sendPasswordResetEmail"), {
          context: "Failed to send password reset email",
          userId: user.id,
        });
        // Clean up the token if email fails
        await prisma.user.update({
          where: { id: user.id },
          data: {
            reset_token: null,
            reset_token_expires: null,
          },
        });
        return false;
      }

      return true;
    } catch (error) {
      console.log(error);
      return true;
    }
  }

  /**
   * Validate reset token and get user
   */
  async validateResetToken(prisma: TenantPrismaClient, token: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { reset_token: token },
    });

    if (!user || !user.reset_token_expires) {
      return false;
    }

    // Check if token is expired
    if (user.reset_token_expires < new Date()) {
      return false;
    }

    return true;
  }

  /**
   * Reset password with token
   */
  async resetPassword(prisma: TenantPrismaClient, token: string, newPassword: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { reset_token: token },
    });

    if (!user || !user.reset_token_expires) {
      return false;
    }

    // Check if token is expired
    if (user.reset_token_expires < new Date()) {
      return false;
    }

    // Hash new password and update user
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        reset_token: null,
        reset_token_expires: null,
      },
    });

    return true;
  }

  async getUserProfile(prisma: TenantPrismaClient, userId: number) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar_public_id: true,
        avatar_secure_url: true,
        roles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                description: true,
                permissions: {
                  include: {
                    permission: { select: { id: true, name: true, key: true } },
                  },
                },
              },
            },
          },
        },
        created_at: true,
        last_login: true,
      },
    });
    return user;
  }

  /**
   * Update user password
   */
  async updatePassword(
    prisma: TenantPrismaClient,
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });

    if (!user?.password) {
      return false;
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return false;
    }

    // Hash and update new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return true;
  }

  /**
   * Verify email with token
   */
  async verifyEmail(prisma: TenantPrismaClient, token: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { verification_token: token },
    });

    if (!user || !user.verification_expires) {
      return false;
    }

    // Check if token is expired
    if (user.verification_expires < new Date()) {
      return false;
    }

    // Update user as verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        email_verified: true,
        verification_token: null,
        verification_expires: null,
      },
    });

    return true;
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(prisma: TenantPrismaClient, email: string): Promise<boolean> {
    const user = await prisma.user.findFirst({ where: { email } });

    if (!user) {
      return false;
    }

    // Check if already verified
    if (user.email_verified) {
      return false;
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString("base64url");
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

    // Update user with new token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        verification_token: verificationToken,
        verification_expires: verificationExpires,
      },
    });

    // Send verification email
    try {
      emailService.sendEmailVerificationEmail(user.email, verificationToken);
      return true;
    } catch (emailError) {
      logError(emailError as Error, {
        context: "Failed to send verification email",
      });
      // Clean up the token if email fails
      await prisma.user.update({
        where: { id: user.id },
        data: {
          verification_token: null,
          verification_expires: null,
        },
      });
      return false;
    }
  }

  /**
   * Update user status
   */
  async updateUserStatus(prisma: TenantPrismaClient, userId: number, status: string): Promise<boolean> {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { status: status as UserStatus },
      });
      return true;
    } catch (error) {
      logError(error as Error, { context: "Error updating user status:" });
      return false;
    }
  }

  /**
   * Suspend user account
   */
  async suspendUser(prisma: TenantPrismaClient, userId: number): Promise<boolean> {
    return this.updateUserStatus(prisma, userId, UserStatus.SUSPENDED);
  }

  /**
   * Disable user account
   */
  async disableUser(prisma: TenantPrismaClient, userId: number): Promise<boolean> {
    return this.updateUserStatus(prisma, userId, UserStatus.DISABLED);
  }

  /**
   * Activate user account
   */
  async activateUser(prisma: TenantPrismaClient, userId: number): Promise<boolean> {
    return this.updateUserStatus(prisma, userId, UserStatus.ACTIVE);
  }

  /**
   * Deactivate user account
   */
  async deactivateUser(prisma: TenantPrismaClient, userId: number): Promise<boolean> {
    return this.updateUserStatus(prisma, userId, UserStatus.INACTIVE);
  }

  /**
   * Get user status
   */
  async getUserStatus(prisma: TenantPrismaClient, userId: number): Promise<UserStatus | null> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { status: true },
      });
      return user?.status || null;
    } catch (error) {
      logError(error as Error, { context: "Error getting user status" });
      return null;
    }
  }

  /**
   * Notify all admins about new user registration
   */
  private async notifyAdminsAboutNewUser(prisma: TenantPrismaClient, user: any): Promise<void> {
    try {
      // Import notification service dynamically to avoid circular dependency
      const { default: NotificationService } = await import('../notification/notification.service');
      const notificationService = new (NotificationService as any)();

      // Get all admin users
      const adminUsers = await prisma.user.findMany({
        where: {
          roles: {
            some: {
              role: {
                name: 'ADMIN'
              }
            }
          },
          is_active: true,
        },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });

      if (adminUsers.length === 0) {
        logger.warn('No admin users found to notify about new registration');
        return;
      }

      // Create notifications for each admin
      const notificationPromises = adminUsers.map((admin: any) =>
        notificationService.createNotification({
          userId: admin.id,
          type: 'USER_REGISTRATION',
          priority: 'HIGH',
          title: 'New User Registration',
          message: `New user ${user.name} (${user.email}) has registered and is awaiting approval.`,
          data: {
            newUserId: user.id,
            newUserEmail: user.email,
            newUserName: user.name,
          },
          actionUrl: `/admin/users/pending/${user.id}`,
          actionLabel: 'Review User',
        })
      );

      // Send email notifications to admins
      const emailPromises = adminUsers.map((admin: any) =>
        emailService.sendEmail({
          to: admin.email,
          subject: '🔔 New User Registration - Approval Required',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2c3e50;">New User Registration</h2>
              <p>Hello ${admin.name || 'Admin'},</p>
              <p>A new user has registered on the platform and requires your approval:</p>
              <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                <p><strong>Name:</strong> ${user.name}</p>
                <p><strong>Email:</strong> ${user.email}</p>
                <p><strong>Phone:</strong> ${user.phone || 'Not provided'}</p>
                <p><strong>User ID:</strong> ${user.userId}</p>
                <p><strong>Registration Date:</strong> ${new Date(user.created_at).toLocaleString()}</p>
              </div>
              <p>Please review and approve/reject this user account from the admin dashboard.</p>
              <p style="margin-top: 30px; color: #7f8c8d; font-size: 12px;">
                This is an automated notification from OptiluxCRM.
              </p>
            </div>
          `,
        })
      );

      await Promise.all([...notificationPromises, ...emailPromises]);
      logger.info(`Notified ${adminUsers.length} admin(s) about new user registration`);
    } catch (error) {
      logError(error as Error, { context: 'Error notifying admins about new user' });
      throw error;
    }
  }

  /**
   * Approve user account (Admin only)
   */
  async approveUser(prisma: TenantPrismaClient, userId: number, approvedBy: number): Promise<any> {
    try {
      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          is_approved: true,
          email_verified: true,
        },
      });

      if (!user) {
        throw new Error("User not found");
      }

      if (user.is_approved) {
        throw new Error("User is already approved");
      }

      if (!user.email_verified) {
        throw new Error("User must verify their email before approval");
      }

      // Use transaction to update user and assign role atomically
      const updatedUser = await prisma.$transaction(async (tx: any) => {
        // Update user approval status
        const approved = await tx.user.update({
          where: { id: userId },
          data: {
            is_approved: true,
            approved_at: new Date(),
            approved_by: approvedBy,
          },
          select: {
            id: true,
            userId: true,
            name: true,
            email: true,
            phone: true,
            is_approved: true,
            approved_at: true,
            email_verified: true,
            created_at: true,
          },
        });

        // Assign AGENT role (roleId: 3) to the user
        await tx.userRole.upsert({
          where: {
            userId_roleId: {
              userId: userId,
              roleId: 3, // AGENT role
            },
          },
          update: {}, // No update needed if exists
          create: {
            userId: userId,
            roleId: 3, // AGENT role
          },
        });

        return approved;
      });

      // Send approval email to user
      try {
        await emailService.sendEmail({
          to: updatedUser.email,
          subject: "✅ Your Account Has Been Approved!",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #27ae60;">Account Approved!</h2>
              <p>Hello ${updatedUser.name},</p>
              <p>Great news! Your account has been approved by our admin team.</p>
              <div style="background-color: #d4edda; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #27ae60;">
                <p style="margin: 0;"><strong>✓ You can now log in and access all features</strong></p>
              </div>
              <p>Your account details:</p>
              <ul>
                <li><strong>User ID:</strong> ${updatedUser.userId}</li>
                <li><strong>Email:</strong> ${updatedUser.email}</li>
                <li><strong>Approved on:</strong> ${new Date().toLocaleString()}</li>
              </ul>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/login" 
                   style="background-color: #27ae60; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                  Log In Now
                </a>
              </div>
              <p>If you have any questions, please don't hesitate to contact our support team.</p>
              <p style="margin-top: 30px; color: #7f8c8d; font-size: 12px;">
                This is an automated notification from OptiluxCRM.
              </p>
            </div>
          `,
        });
      } catch (emailError) {
        logError(emailError as Error, {
          context: "Failed to send approval email to user",
        });
        // Don't fail the approval if email fails
      }

      // Create notification for the user
      try {
        const { default: NotificationService } = await import(
          "../notification/notification.service"
        );
        const notificationService = new (NotificationService as any)();

        await notificationService.createNotification({
          userId: updatedUser.id,
          type: "ACCOUNT_APPROVED",
          priority: "HIGH",
          title: "Account Approved!",
          message:
            "Your account has been approved. You can now log in and access all features.",
          actionUrl: "/login",
          actionLabel: "Log In",
        });
      } catch (notifyError) {
        logError(notifyError as Error, {
          context: "Failed to create approval notification for user",
        });
      }

      logger.info(
        `User ${userId} approved by admin ${approvedBy} and assigned AGENT role`,
      );
      return updatedUser;
    } catch (error) {
      logError(error as Error, { context: 'Error approving user' });
      throw error;
    }
  }

  /**
   * Reject user account (Admin only)
   */
  async rejectUser(prisma: TenantPrismaClient, userId: number, reason?: string): Promise<boolean> {
    try {
      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          is_approved: true,
        },
      });

      if (!user) {
        throw new Error('User not found');
      }

      if (user.is_approved) {
        throw new Error('Cannot reject an already approved user');
      }

      // Send rejection email to user
      try {
        await emailService.sendEmail({
          to: user.email,
          subject: '❌ Account Registration - Action Required',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #e74c3c;">Account Registration Update</h2>
              <p>Hello ${user.name},</p>
              <p>Thank you for your interest in joining our platform.</p>
              <div style="background-color: #f8d7da; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #e74c3c;">
                <p style="margin: 0;"><strong>Unfortunately, we are unable to approve your registration at this time.</strong></p>
              </div>
              ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
              <p>If you believe this is a mistake or would like more information, please contact our support team.</p>
              <p style="margin-top: 30px; color: #7f8c8d; font-size: 12px;">
                This is an automated notification from OptiluxCRM.
              </p>
            </div>
          `,
        });
      } catch (emailError) {
        logError(emailError as Error, { context: 'Failed to send rejection email to user' });
      }

      // Delete the user account
      await prisma.user.delete({
        where: { id: userId },
      });

      logger.info(`User ${userId} rejected and deleted`);
      return true;
    } catch (error) {
      logError(error as Error, { context: 'Error rejecting user' });
      throw error;
    }
  }

  /**
   * Get pending approval users (Admin only)
   */
  async getPendingApprovalUsers(
    prisma: TenantPrismaClient,
    filters?: {
      page?: number;
      limit?: number;
      search?: string;
    },
  ): Promise<{ users: any[]; total: number; page: number; totalPages: number }> {
    try {
      const page = filters?.page || 1;
      const limit = filters?.limit || 10;
      const skip = (page - 1) * limit;

      const where: any = {
        is_approved: false,
        email_verified: true, // Only show users who have verified their email
      };

      if (filters?.search) {
        where.OR = [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } },
          { userId: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' },
          select: {
            id: true,
            userId: true,
            name: true,
            email: true,
            phone: true,
            is_approved: true,
            email_verified: true,
            created_at: true,
            last_login: true,
          },
        }),
        prisma.user.count({ where }),
      ]);

      return {
        users,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      logError(error as Error, { context: 'Error getting pending approval users' });
      throw error;
    }
  }
}