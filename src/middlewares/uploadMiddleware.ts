import multer from 'multer';
import { Request, Response, NextFunction } from 'express';

// Configure multer for memory storage (we'll upload to Cloudinary from memory)
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check if file is an image
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'));
  }
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Middleware for single file upload
export const uploadSingle = (fieldName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    upload.single(fieldName)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'File too large. Maximum size is 10MB.' });
        }
        return res.status(400).json({ message: `Upload error: ${err.message}` });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  };
};

// Middleware for multiple file upload
export const uploadMultiple = (fieldName: string, maxCount: number = 10) => {
  return (req: Request, res: Response, next: NextFunction) => {
    upload.array(fieldName, maxCount)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'File too large. Maximum size is 10MB.' });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ message: `Too many files. Maximum is ${maxCount}.` });
        }
        return res.status(400).json({ message: `Upload error: ${err.message}` });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  };
};

// Middleware for fields with different names
export const uploadFields = (fields: { name: string; maxCount: number }[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    upload.fields(fields)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'File too large. Maximum size is 10MB.' });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ message: 'Unexpected field name or too many files.' });
        }
        return res.status(400).json({ message: `Upload error: ${err.message}` });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  };
};

// Middleware for gallery images (before and after)
export const uploadGalleryImages = uploadFields([
  { name: 'before_image', maxCount: 1 },
  { name: 'after_image', maxCount: 1 },
]);

// Middleware for booking job images
export const uploadBookingJobImages = uploadFields([
  { name: 'before_img', maxCount: 1 },
  { name: 'after_img', maxCount: 1 },
]);

// Middleware for user avatar
export const uploadAvatar = uploadSingle('avatar');

// Middleware for service hero image
export const uploadServiceHero = uploadSingle('hero_image');

// Middleware for application images
export const uploadApplicationImage = uploadSingle('image');

// Middleware for blog post image
export const uploadBlogPostImage = uploadSingle('blog_image');

// Middleware for booking image (customer upload before service)
export const uploadBookingImage = uploadSingle('booking_image');

// Validation middleware to ensure required files are present
export const validateRequiredFiles = (requiredFields: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const file = req.file;

    // Check if we have files
    if (!files && !file) {
      return res.status(400).json({ 
        message: 'No files uploaded',
        required_fields: requiredFields 
      });
    }

    // Validate required fields for multiple files
    if (files) {
      for (const fieldName of requiredFields) {
        if (!files[fieldName] || files[fieldName].length === 0) {
          return res.status(400).json({ 
            message: `Missing required file: ${fieldName}`,
            required_fields: requiredFields 
          });
        }
      }
    }

    // Validate required field for single file
    if (file && requiredFields.length === 1) {
      // Single file upload is valid
    } else if (!file && requiredFields.length === 1) {
      return res.status(400).json({ 
        message: `Missing required file: ${requiredFields[0]}`,
        required_fields: requiredFields 
      });
    }

    next();
  };
};

// Middleware to validate image dimensions (optional)
export const validateImageDimensions = (minWidth?: number, minHeight?: number, maxWidth?: number, maxHeight?: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // This would require an image processing library like sharp
      // For now, we'll skip this validation and implement it later if needed
      next();
    } catch (error) {
      res.status(400).json({ message: 'Invalid image dimensions' });
    }
  };
};

export default {
  uploadSingle,
  uploadMultiple,
  uploadFields,
  uploadGalleryImages,
  uploadBookingJobImages,
  uploadAvatar,
  uploadServiceHero,
  uploadApplicationImage,
  uploadBlogPostImage,
  uploadBookingImage,
  validateRequiredFiles,
  validateImageDimensions,
};