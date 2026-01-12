import { Router } from 'express';
import { broadcastController } from './broadcast.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);

// Admin Routes (Created by Super Admin)
router.post('/admin/broadcasts', broadcastController.createBroadcast);

// Shared Routes (Tenant Admins & Super Admins)
router.get('/admin/broadcasts', broadcastController.getBroadcasts);
router.post('/admin/broadcasts/:id/read', broadcastController.markAsRead);

export { router as broadcastRoutes };
