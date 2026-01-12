import { Router } from 'express';
import { globalSettingsController } from './global-settings.controller';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { superAdminMiddleware } from '../../middlewares/superAdminMiddleware';
import multer from 'multer';

// Use memory storage for uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

const router = Router();

// Public route to get branding (for login page etc)
router.get('/branding', globalSettingsController.getSettings);

// Admin Routes
router.use(authMiddleware, superAdminMiddleware);

router.put('/branding', globalSettingsController.updateSettings);

router.post(
  '/branding/logo', 
  upload.single('logo'), 
  globalSettingsController.uploadLogo
);

router.post(
  '/branding/favicon', 
  upload.single('favicon'), 
  globalSettingsController.uploadFavicon
);

export { router as globalSettingsRoutes };
