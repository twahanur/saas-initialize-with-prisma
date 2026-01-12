import { Router } from 'express';
import { UserController } from './user.controller';
import { authMiddleware } from "../../middlewares/authMiddleware";
import { requirePermission } from "../../middlewares/permissionMiddleware";
import { validateBody, validateParams, validateQuery } from '../../validations/validation.middleware';
import { 
  createUserSchema, 
  updateUserSchema, 
  userIdSchema, 
  userQuerySchema 
} from './user.validation';

const router = Router();
const userController = new UserController();

// Create user with validation (Requires users.create permission)
router.post(
  "/",
  authMiddleware,
  requirePermission("users.create"),
  validateBody(createUserSchema),
  userController.createUser,
);

// Get all users with optional query filters (Requires users.view permission)
router.get(
  "/",
  authMiddleware,
  requirePermission("users.view"),
  // validateQuery(userQuerySchema),
  userController.getUsers,
);

// Get Own profile
router.get(
  "/profile",
  authMiddleware,
  userController.profile,
);

router.get(
  "/without-roles",
  authMiddleware,
  requirePermission("users.view"),
  userController.getUsersWithoutRoles,
);

router.get(
  "/unassigned-agents",
  authMiddleware,
  requirePermission("users.view"),
  userController.getUnassignedAgents,
);
// Get user by custom userId (like OPT-000001) (Requires users.view permission)
router.get(
  "/custom/:userId",
  authMiddleware,
  requirePermission("users.view"),
  userController.getUserByUserId,
);

// Get all agents not assigned to any team (Requires users.view permission)
// Place this BEFORE numeric :id routes to avoid collisions


// Get user by ID with parameter validation (Requires users.view permission)
router.get(
  "/:id",
  authMiddleware,
  requirePermission("users.view"),
  validateParams(userIdSchema),
  userController.getUserById,
);

// Update user with validation (Requires users.update permission)
router.put(
  "/:id",
  authMiddleware,
  requirePermission("users.update"),
  validateParams(userIdSchema),
  validateBody(updateUserSchema),
  userController.updateUser,
);

// Delete user with parameter validation (Requires users.delete permission)
router.delete(
  "/:id",
  authMiddleware,
  requirePermission("users.delete"),
  validateParams(userIdSchema),
  userController.deleteUser,
);

export default router;