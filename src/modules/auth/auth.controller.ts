import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { logError, createServiceLogger } from "../../utils/logger";
import {
  sendSuccess,
  sendError,
  sendCreated,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden,
  sendConflict,
  sendNotFound,
} from "../../utils/sendResponse";
import landlordPrisma from "../../config/database";

const authService = new AuthService();
const logger = createServiceLogger("auth-controller");

export class AuthController {
  async signup(req: Request, res: Response) {
    try {
      const user = await authService.signup((req as any).tenantPrisma, req.body);

      let message =
        "User registered successfully. Please check your email to verify your account.";

      sendCreated(res, message, user);
    } catch (error: any) {
      logError(error as Error, {
        context: "user-signup",
        email: req.body.email,
      });

      // Handle specific validation errors
      if (error.message.includes("already exists")) {
        return sendConflict(res, error.message);
      }

      sendError(res, "Failed to register user. Please try again.");
    }
  }

  async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      const tokens = await authService.login(landlordPrisma, email, password);
      if (!tokens) {
        return sendUnauthorized(res, "Invalid email or password");
      }

      // Set refresh token in HTTP-only cookie
      // For development (localhost): secure can be false
      // For production (HTTPS): secure must be true with sameSite: "none"
      const isProduction = process.env.NODE_ENV === "production";
      const isLocalhost = req.headers.origin?.includes("localhost");

      // Set refresh token in HTTP-only cookie
      res.cookie("refreshToken", tokens.refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        // maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });

      // Set access token in HTTP-only cookie
      res.cookie("accessToken", tokens.accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        // maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      sendSuccess(res, "Login successful", {
        token: tokens.accessToken,
        userData: tokens.userData,
      });
    } catch (error: any) {
      logError(error as Error, {
        context: "user-login",
        email: req.body.email,
      });

      // Handle specific error cases with proper messages
      if (error.message.includes("verify your email")) {
        return sendForbidden(res, error.message);
      }

      if (error.message.includes("pending admin approval") || error.message.includes("awaiting approval")) {
        return sendForbidden(res, error.message);
      }

      if (error.message.includes("inactive")) {
        return sendForbidden(res, error.message);
      }

      if (error.message.includes("disabled")) {
        return sendForbidden(res, error.message);
      }

      if (error.message.includes("suspended")) {
        return sendForbidden(res, error.message);
      }

      if (
        error.message.includes("Invalid") ||
        error.message.includes("not found")
      ) {
        return sendUnauthorized(res, "Invalid email or password");
      }

      sendError(res, "Login failed. Please try again.");
    }
  }

  async refreshToken(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        return sendUnauthorized(res, "Refresh token not found");
      }

      const tokens = await authService.refreshAccessToken((req as any).tenantPrisma, refreshToken);
      if (!tokens) {
        return sendForbidden(res, "Invalid or expired refresh token");
      }

      // Set new refresh token in HTTP-only cookie (same settings as login)
      const isProduction = process.env.NODE_ENV === "production";

      res.cookie("refreshToken", tokens.refreshToken, {
        httpOnly: true,
        secure: isProduction,
        path: "/",
        sameSite: isProduction ? "none" : "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });

      // Set new access token in HTTP-only cookie
      res.cookie("accessToken", tokens.accessToken, {
        httpOnly: true,
        secure: isProduction,
        path: "/",
        sameSite: isProduction ? "none" : "lax",
        maxAge: 15 * 60 * 1000, // 15 minutes
      });

      sendSuccess(res, "Token refreshed successfully", {
        token: tokens.accessToken,
      });
    } catch (error) {
      logError(error as Error, { context: "refreshing-token" });
      sendError(res, "Error refreshing token");
    }
  }

  async logout(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        return sendError(res, "No refresh token provided");
      }
      console.log(refreshToken);
      if (refreshToken) {
        await authService.revokeRefreshToken((req as any).tenantPrisma, refreshToken);
      }

      // Clear cookies with same settings as when they were set
      const isProduction = process.env.NODE_ENV === "production";

      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: isProduction,
        path: "/",
        sameSite: isProduction ? "none" : "lax",
      });

      res.clearCookie("accessToken", {
        httpOnly: true,
        secure: isProduction,
        path: "/",
        sameSite: isProduction ? "none" : "lax",
      });

      sendSuccess(res, "Successfully logged out");
    } catch (error) {
      sendError(res, "Error logging out");
    }
  }

  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;
      const result = await authService.generatePasswordResetToken((req as any).tenantPrisma, email);
      if (!result) {
        return sendNotFound(res, "Email not found");
      }
      sendSuccess(
        res,
        "Password reset instructions have been sent to your email",
      );
    } catch (error: any) {
      logError(error as Error, {
        context: "forgot-password",
        email: req.body.email,
      });

      // Handle specific errors
      if (error.message.includes("not found")) {
        return sendNotFound(res, "Email not found");
      }

      sendError(res, "Error processing password reset request");
    }
  }

  async validateResetToken(req: Request, res: Response) {
    try {
      const { token } = req.params;
      const isValid = await authService.validateResetToken((req as any).tenantPrisma, token);
      if (!isValid) {
        return sendBadRequest(res, "Invalid or expired reset token");
      }
      sendSuccess(res, "Token is valid");
    } catch (error: any) {
      logError(error as Error, { context: "validate-reset-token" });
      
      if (error.message.includes("Invalid") || error.message.includes("expired")) {
        return sendBadRequest(res, error.message);
      }

      sendError(res, "Error validating reset token");
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const { token } = req.params;
      const { password } = req.body;

      const result = await authService.resetPassword((req as any).tenantPrisma, token, password);
      if (!result) {
        return sendBadRequest(res, "Invalid or expired reset token");
      }
      sendSuccess(res, "Password has been reset successfully");
    } catch (error: any) {
      logError(error as Error, { context: "reset-password" });

      if (error.message.includes("Invalid") || error.message.includes("expired")) {
        return sendBadRequest(res, error.message);
      }

      sendError(res, "Error resetting password");
    }
  }

  async profile(req: Request, res: Response) {
    try {
      console.log("Called\n\n\n\n\n");
      const userId = (req as any).user.id;
      const user = await authService.getUserProfile((req as any).tenantPrisma, userId);
      if (!user) return sendNotFound(res, "User not found");
      sendSuccess(res, "Retrieve user profile successfully", user);
    } catch (error: any) {
      logError(error as Error, { context: "get-profile", userId: (req as any).user?.id });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      sendError(res, "Server error");
    }
  }

  /**
   * Update password for logged-in user
   */
  async updatePassword(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { currentPassword, newPassword } = req.body;

      const success = await authService.updatePassword(
        (req as any).tenantPrisma,
        userId,
        currentPassword,
        newPassword,
      );

      if (!success) {
        return sendBadRequest(res, "Current password is incorrect");
      }

      sendSuccess(res, "Password updated successfully");
    } catch (error: any) {
      logError(error as Error, { context: "update-password", userId: (req as any).user?.id });

      if (error.message.includes("incorrect") || error.message.includes("invalid")) {
        return sendBadRequest(res, error.message);
      }

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      sendError(res, "Error updating password");
    }
  }

  /**
   * Verify email with token
   */
  async verifyEmail(req: Request, res: Response) {
    try {
      const { token } = req.params;
      const success = await authService.verifyEmail((req as any).tenantPrisma, token);

      if (!success) {
        return sendBadRequest(res, "Invalid or expired verification token");
      }

      sendSuccess(res, "Email verified successfully! You can now log in.");
    } catch (error: any) {
      logError(error as Error, { context: "verify-email" });

      if (error.message.includes("Invalid") || error.message.includes("expired")) {
        return sendBadRequest(res, error.message);
      }

      sendError(res, "Error verifying email");
    }
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(req: Request, res: Response) {
    try {
      const { email } = req.body;
      const success = await authService.resendVerificationEmail((req as any).tenantPrisma, email);

      if (!success) {
        return sendBadRequest(
          res,
          "Unable to send verification email. Email may not exist, already be verified, or not be a customer account.",
        );
      }

      sendSuccess(
        res,
        "Verification email sent successfully. Please check your inbox.",
      );
    } catch (error: any) {
      logError(error as Error, { context: "resend-verification-email", email: req.body.email });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "Email not found");
      }

      if (error.message.includes("already verified")) {
        return sendBadRequest(res, "Email is already verified");
      }

      sendError(res, "Error sending verification email");
    }
  }

  /**
   * Update user status (Admin only)
   */
  async updateUserStatus(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { status } = req.body;

      // Validate status
      const validStatuses = ["ACTIVE", "INACTIVE", "SUSPENDED", "DISABLED"];
      if (!validStatuses.includes(status)) {
        return sendBadRequest(
          res,
          "Invalid status. Must be one of: ACTIVE, INACTIVE, SUSPENDED, DISABLED",
        );
      }

      const success = await authService.updateUserStatus(
        (req as any).tenantPrisma,
        parseInt(userId),
        status,
      );

      if (!success) {
        return sendBadRequest(res, "Failed to update user status");
      }

      sendSuccess(res, `User status updated to ${status} successfully`);
    } catch (error: any) {
      logError(error as Error, { context: "update-user-status", userId: req.params.userId });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      if (error.message.includes("Invalid")) {
        return sendBadRequest(res, error.message);
      }

      sendError(res, "Error updating user status");
    }
  }

  /**
   * Suspend user account (Admin only)
   */
  async suspendUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const success = await authService.suspendUser((req as any).tenantPrisma, parseInt(userId));

      if (!success) {
        return sendBadRequest(res, "Failed to suspend user");
      }

      sendSuccess(res, "User suspended successfully");
    } catch (error: any) {
      logError(error as Error, { context: "suspend-user", userId: req.params.userId });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      sendError(res, "Error suspending user");
    }
  }

  /**
   * Activate user account (Admin only)
   */
  async activateUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const success = await authService.activateUser((req as any).tenantPrisma, parseInt(userId));

      if (!success) {
        return sendBadRequest(res, "Failed to activate user");
      }

      sendSuccess(res, "User activated successfully");
    } catch (error: any) {
      logError(error as Error, { context: "activate-user", userId: req.params.userId });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      sendError(res, "Error activating user");
    }
  }

  /**
   * Get user status
   */
  async getUserStatus(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const status = await authService.getUserStatus((req as any).tenantPrisma, parseInt(userId));

      if (!status) {
        return sendNotFound(res, "User not found");
      }

      sendSuccess(res, "User status retrieved successfully", { status });
    } catch (error: any) {
      logError(error as Error, { context: "get-user-status", userId: req.params.userId });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      sendError(res, "Error retrieving user status");
    }
  }

  /**
   * Get pending approval users (Admin only)
   */
  async getPendingApprovalUsers(req: Request, res: Response) {
    try {
      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const search = req.query.search as string;

      const result = await authService.getPendingApprovalUsers((req as any).tenantPrisma, {
        page,
        limit,
        search,
      });

      sendSuccess(res, "Pending approval users retrieved successfully", result);
    } catch (error: any) {
      logError(error as Error, { context: "get-pending-approval-users" });
      sendError(res, "Error retrieving pending approval users");
    }
  }

  /**
   * Approve user (Admin only)
   */
  async approveUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const adminId = (req as any).user.id;

      const user = await authService.approveUser((req as any).tenantPrisma, parseInt(userId), adminId);
      sendSuccess(res, "User approved successfully", user);
    } catch (error: any) {
      logError(error as Error, { context: "approve-user", userId: req.params.userId });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      if (error.message.includes("already approved")) {
        return sendBadRequest(res, error.message);
      }

      if (error.message.includes("verify their email")) {
        return sendBadRequest(res, error.message);
      }

      sendError(res, "Error approving user");
    }
  }

  /**
   * Reject user (Admin only)
   */
  async rejectUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { reason } = req.body;

      await authService.rejectUser((req as any).tenantPrisma, parseInt(userId), reason);
      sendSuccess(res, "User rejected and account deleted successfully");
    } catch (error: any) {
      logError(error as Error, { context: "reject-user", userId: req.params.userId });

      if (error.message.includes("not found")) {
        return sendNotFound(res, "User not found");
      }

      if (error.message.includes("already approved")) {
        return sendBadRequest(res, error.message);
      }

      sendError(res, "Error rejecting user");
    }
  }
}
