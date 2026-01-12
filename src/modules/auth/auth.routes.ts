import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validateBody, validateParams } from '../../validations/validation.middleware';
import { 
  registerSchema, 
  loginSchema, 
  forgotPasswordSchema, 
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema
} from './auth.validation';
import { changePasswordSchema } from '../user/user.validation';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { requirePermission } from "../../middlewares/permissionMiddleware";
import { authRateLimiter, rateLimiter } from "../../middlewares/rateLimiter";

const router = Router();
const authController = new AuthController();

// Rate limiter for signup (10 attempts per 15 minutes per IP)
const signupRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: "rl:signup:",
  message: "Too many signup attempts. Please try again later.",
});

// User registration with validation
router.post(
  "/signup",
  signupRateLimiter,
  validateBody(registerSchema),
  authController.signup,
);

// User login with validation (uses authRateLimiter - stricter)
router.post("/login", authRateLimiter, validateBody(loginSchema), authController.login);

// Refresh token
router.post('/refresh-token', authController.refreshToken);

// Logout
router.post("/logout", authController.logout);

// Forgot password with validation (rate limited to prevent abuse)
router.post(
  "/forgot-password",
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);

// Validate reset token
router.get('/reset-password/:token/validate', authController.validateResetToken);

// Reset password with validation
router.post('/reset-password/:token', 
  validateBody(resetPasswordSchema), 
  authController.resetPassword
);

// Get user profile
router.get('/profile', authMiddleware, authController.profile);

// Update password with validation
router.post('/update-password', 
  authMiddleware, 
  validateBody(changePasswordSchema), 
  authController.updatePassword
);

// Email verification
router.get('/verify-email/:token', authController.verifyEmail);

// Resend verification email
router.post('/resend-verification', 
  validateBody(resendVerificationSchema), 
  authController.resendVerificationEmail
);

// User Status Management (Admin only - Requires users.update permission)
router.put(
  "/users/:userId/status",
  authMiddleware,
  requirePermission("users.update"),
  authController.updateUserStatus,
);

router.post(
  "/users/:userId/suspend",
  authMiddleware,
  requirePermission("users.update"),
  authController.suspendUser,
);

router.post(
  "/users/:userId/activate",
  authMiddleware,
  requirePermission("users.update"),
  authController.activateUser,
);

router.get(
  "/users/:userId/status",
  authMiddleware,
  requirePermission("users.view"),
  authController.getUserStatus,
);

// User Approval Management (Admin only - Requires users.approve permission)

/**
 * @route   GET /api/v1/auth/users/pending-approval
 * @desc    Get all users pending admin approval
 * @access  Private (Admin only - users.approve permission)
 */
router.get(
  "/users/pending-approval",
  authMiddleware,
  requirePermission("users.approve"),
  authController.getPendingApprovalUsers,
);

/**
 * @route   POST /api/v1/auth/users/:userId/approve
 * @desc    Approve a user account
 * @access  Private (Admin only - users.approve permission)
 */
router.post(
  "/users/:userId/approve",
  authMiddleware,
  requirePermission("users.approve"),
  authController.approveUser,
);

/**
 * @route   POST /api/v1/auth/users/:userId/reject
 * @desc    Reject a user account and delete it
 * @access  Private (Admin only - users.approve permission)
 */
router.post(
  "/users/:userId/reject",
  authMiddleware,
  requirePermission("users.approve"),
  authController.rejectUser,
);

export default router;
