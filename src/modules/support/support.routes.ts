import { Router } from 'express';
import { supportController } from './support.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { superAdminMiddleware } from '../../middlewares/superAdminMiddleware';

const router = Router();

router.use(authMiddleware);

// Common Routes
router.post('/', supportController.createTicket);
router.get('/', supportController.getTickets);
router.get('/:id', supportController.getTicket);
router.post('/:id/reply', supportController.addReply);

// Admin Only Routes
router.patch('/:id', superAdminMiddleware, supportController.updateTicket);

export { router as supportRoutes };
