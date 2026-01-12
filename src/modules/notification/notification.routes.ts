import { Router } from "express";
import notificationController from "./notification.controller";
import { authMiddleware } from "../../middlewares/authMiddleware";

const router = Router();

// All routes require authentication
// router.use(authMiddleware);

router.get("/",authMiddleware, notificationController.getNotifications);

/**
 * @route   GET /api/v1/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get("/unread-count",authMiddleware, notificationController.getUnreadCount);

/**
 * @route   patch /api/v1/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.patch("/read-all", authMiddleware, notificationController.markAllAsRead);

/**
 * @route   patch /api/v1/notifications/:id/read
 * @desc    Mark specific notification as read
 * @access  Private
 */
router.patch("/:id/read", authMiddleware, notificationController.markAsRead);

/**
 * @route   DELETE /api/v1/notifications/read
 * @desc    Delete all read notifications
 * @access  Private
 */
router.delete("/read",authMiddleware, notificationController.deleteAllRead);

/**
 * @route   DELETE /api/v1/notifications/:id
 * @desc    Delete specific notification
 * @access  Private
 */
router.delete("/:id",authMiddleware, notificationController.deleteNotification);

/**
 * @route   GET /api/v1/notifications/push/vapid-key
 * @desc    Get VAPID public key for push notifications
 * @access  Private
 */
router.get("/push/vapid-key",authMiddleware, notificationController.getVapidPublicKey);

/**
 * @route   POST /api/v1/notifications/push/subscribe
 * @desc    Subscribe to push notifications
 * @access  Private
 */
router.post("/push/subscribe",authMiddleware, notificationController.subscribeToPush);

/**
 * @route   POST /api/v1/notifications/push/unsubscribe
 * @desc    Unsubscribe from push notifications
 * @access  Private
 */
router.post("/push/unsubscribe",authMiddleware, notificationController.unsubscribeFromPush);

/**
 * @route   GET /api/v1/notifications/push/subscriptions
 * @desc    Get user's push subscriptions
 * @access  Private
 */
router.get("/push/subscriptions",authMiddleware, notificationController.getUserSubscriptions);

/**
 * Test route: create a notification (use Postman)
 * POST /api/v1/notifications/create-test
 */
router.post("/create-test", authMiddleware, notificationController.createTestNotification);

export default router;
