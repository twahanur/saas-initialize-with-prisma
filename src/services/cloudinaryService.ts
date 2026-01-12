import { v2 as cloudinary } from 'cloudinary';
import { logError, createServiceLogger } from '../utils/logger';
import { Readable } from 'stream';
const logger = createServiceLogger('cloudinaryService-service');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface CloudinaryUploadOptions {
  folder?: string;
  public_id?: string;
  transformation?: any;
  resource_type?: 'image' | 'video' | 'raw' | 'auto';
  format?: string;
  quality?: string | number;
  width?: number;
  height?: number;
  crop?: string;
  tags?: string[];
}

export interface CloudinaryUploadResult {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  tags: string[];
  bytes: number;
  type: string;
  etag: string;
  placeholder: boolean;
  url: string;
  secure_url: string;
  folder: string;
  access_mode: string;
  original_filename: string;
}

export interface CloudinaryDeleteResult {
  result: string;
}

export class CloudinaryService {
  /**
   * Upload image from buffer
   */
  async uploadFromBuffer(
    buffer: Buffer,
    options: CloudinaryUploadOptions = {}
  ): Promise<CloudinaryUploadResult> {
    return new Promise((resolve, reject) => {
      const uploadOptions = {
        resource_type: 'image' as const,
        ...options,
      };

      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) {
            reject(error);
          } else if (result) {
            resolve({
              ...result,
              folder: result.folder || undefined
            } as CloudinaryUploadResult);
          } else {
            reject(new Error('Upload failed: No result returned'));
          }
        }
      );

      // Convert buffer to stream and pipe to Cloudinary
      const stream = Readable.from(buffer);
      stream.pipe(uploadStream);
    });
  }

  /**
   * Upload image from URL
   */
  async uploadFromUrl(
    url: string,
    options: CloudinaryUploadOptions = {}
  ): Promise<CloudinaryUploadResult> {
    try {
      const uploadOptions = {
        resource_type: 'image' as const,
        ...options,
      };

      const result = await cloudinary.uploader.upload(url, uploadOptions);
      return {
        ...result,
        folder: result.folder || undefined
      } as CloudinaryUploadResult;
    } catch (error) {
      throw new Error(`Failed to upload image from URL: ${error}`);
    }
  }

  /**
   * Upload image from local file path
   */
  async uploadFromPath(
    filePath: string,
    options: CloudinaryUploadOptions = {}
  ): Promise<CloudinaryUploadResult> {
    try {
      const uploadOptions = {
        resource_type: 'image' as const,
        ...options,
      };

      const result = await cloudinary.uploader.upload(filePath, uploadOptions);
      return {
        ...result,
        folder: result.folder || undefined
      } as CloudinaryUploadResult;
    } catch (error) {
      throw new Error(`Failed to upload image from path: ${error}`);
    }
  }

  /**
   * Delete image by public_id
   */
  async deleteImage(publicId: string): Promise<CloudinaryDeleteResult> {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      return result as CloudinaryDeleteResult;
    } catch (error) {
      throw new Error(`Failed to delete image: ${error}`);
    }
  }

  /**
   * Delete multiple images by public_ids
   */
  async deleteImages(publicIds: string[]): Promise<any> {
    try {
      const result = await cloudinary.api.delete_resources(publicIds);
      return result;
    } catch (error) {
      throw new Error(`Failed to delete images: ${error}`);
    }
  }

  /**
   * Get image details by public_id
   */
  async getImageDetails(publicId: string): Promise<any> {
    try {
      const result = await cloudinary.api.resource(publicId);
      return result;
    } catch (error) {
      throw new Error(`Failed to get image details: ${error}`);
    }
  }

  /**
   * Generate optimized image URL with transformations
   */
  generateOptimizedUrl(
    publicId: string,
    options: {
      width?: number;
      height?: number;
      crop?: string;
      quality?: string | number;
      format?: string;
      fetch_format?: string;
      flags?: string;
    } = {}
  ): string {
    return cloudinary.url(publicId, {
      secure: true,
      ...options,
    });
  }

  /**
   * Upload gallery images (before/after)
   */
  async uploadGalleryImages(
    galleryId: number,
    beforeBuffer: Buffer,
    afterBuffer: Buffer,
    category: string,
    caption?: string
  ): Promise<{
    before_url: string;
    after_url: string;
    before_public_id: string;
    after_public_id: string;
  }> {
    try {
      const timestamp = Date.now();
      const folderName = `gallery/${category.toLowerCase()}`;

      // Upload before image
      const beforeResult = await this.uploadFromBuffer(beforeBuffer, {
        folder: folderName,
        public_id: `gallery_${galleryId}_before_${timestamp}`,
        tags: [`gallery_${galleryId}`, 'before', category.toLowerCase()],
        quality: 'auto'
      });

      // Upload after image
      const afterResult = await this.uploadFromBuffer(afterBuffer, {
        folder: folderName,
        public_id: `gallery_${galleryId}_after_${timestamp}`,
        tags: [`gallery_${galleryId}`, 'after', category.toLowerCase()],
        quality: 'auto'
      });

      return {
        before_url: beforeResult.secure_url,
        after_url: afterResult.secure_url,
        before_public_id: beforeResult.public_id,
        after_public_id: afterResult.public_id,
      };
    } catch (error) {
      logError(error as Error, { context: 'upload gallery images' });
      throw new Error(`Failed to upload gallery images: ${error}`);
    }
  }

  /**
   * Upload user avatar
   */
  async uploadUserAvatar(
    buffer: Buffer,
    userId: number,
    originalFilename?: string
  ): Promise<{
    url: string;
    public_id: string;
  }> {
    try {
      const result = await this.uploadFromBuffer(buffer, {
        folder: 'avatars',
        public_id: `user_${userId}_${Date.now()}`,
        tags: ['avatar', `user_${userId}`],
        transformation: [
          { width: 300, height: 300, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      });

      return {
        url: result.secure_url,
        public_id: result.public_id,
      };
    } catch (error) {
      throw new Error(`Failed to upload user avatar: ${error}`);
    }
  }

  /**
   * Upload service hero image
   */
  async uploadServiceHeroImage(
    buffer: Buffer,
    serviceId: number,
    originalFilename?: string
  ): Promise<{
    url: string;
    public_id: string;
  }> {
    try {
      const result = await this.uploadFromBuffer(buffer, {
        folder: 'services/hero',
        public_id: `hero_${serviceId}_${Date.now()}`,
        tags: ['service', 'hero', `service_${serviceId}`],
        transformation: [
          { width: 1200, height: 600, crop: 'fill' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      });

      return {
        url: result.secure_url,
        public_id: result.public_id,
      };
    } catch (error) {
      throw new Error(`Failed to upload service hero image: ${error}`);
    }
  }

  /**
   * Upload application settings banner/hero image
   */
  async uploadApplicationImage(
    buffer: Buffer,
    imageType: 'banner' | 'hero' | 'logo',
    originalFilename?: string
  ): Promise<{
    url: string;
    public_id: string;
  }> {
    try {
      const transformations: any = {
        banner: [
          { width: 1920, height: 400, crop: 'fill' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
        hero: [
          { width: 1920, height: 1080, crop: 'fill' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
        logo: [
          { width: 300, height: 300, crop: 'fit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      };

      const result = await this.uploadFromBuffer(buffer, {
        folder: `application/${imageType}`,
        public_id: `${imageType}_${Date.now()}`,
        tags: ['application', imageType],
        transformation: transformations[imageType],
      });

      return {
        url: result.secure_url,
        public_id: result.public_id,
      };
    } catch (error) {
      throw new Error(`Failed to upload application ${imageType} image: ${error}`);
    }
  }

  /**
   * Upload booking job images (before/after)
   */
  async uploadBookingJobImages(
    beforeBuffer: Buffer | null,
    afterBuffer: Buffer | null,
    bookingId: number
  ): Promise<{
    before_url?: string;
    after_url?: string;
    before_public_id?: string;
    after_public_id?: string;
  }> {
    try {
      const folderName = `booking-jobs/${bookingId}`;
      const result: any = {};

      if (beforeBuffer) {
        const beforeResult = await this.uploadFromBuffer(beforeBuffer, {
          folder: folderName,
          public_id: `before_${Date.now()}`,
          tags: ['booking-job', 'before', `booking_${bookingId}`],
          quality: 'auto'
        });

        result.before_url = beforeResult.secure_url;
        result.before_public_id = beforeResult.public_id;
      }

      if (afterBuffer) {
        const afterResult = await this.uploadFromBuffer(afterBuffer, {
          folder: folderName,
          public_id: `after_${Date.now()}`,
          tags: ['booking-job', 'after', `booking_${bookingId}`],
          quality: 'auto'
        });

        result.after_url = afterResult.secure_url;
        result.after_public_id = afterResult.public_id;
      }

      return result;
    } catch (error) {
      throw new Error(`Failed to upload booking job images: ${error}`);
    }
  }

  /**
   * Upload blog post image
   */
  async uploadBlogPostImage(
    buffer: Buffer,
    blogPostId: number,
    originalFilename?: string
  ): Promise<{
    url: string;
    public_id: string;
  }> {
    try {
      const result = await this.uploadFromBuffer(buffer, {
        folder: 'blog-posts',
        public_id: `blog_${blogPostId}_${Date.now()}`,
        tags: ['blog-post', `blog_${blogPostId}`],
        transformation: [
          { width: 1200, height: 630, crop: 'fill' }, // Good for social media sharing
          { quality: 'auto', fetch_format: 'auto' },
        ],
      });

      return {
        url: result.secure_url,
        public_id: result.public_id,
      };
    } catch (error) {
      throw new Error(`Failed to upload blog post image: ${error}`);
    }
  }

  /**
   * Upload booking image (by customer before service)
   */
  async uploadBookingImage(
    buffer: Buffer,
    bookingId: number,
    originalFilename?: string
  ): Promise<{
    url: string;
    public_id: string;
  }> {
    try {
      const result = await this.uploadFromBuffer(buffer, {
        folder: 'bookings/customer',
        public_id: `booking_${bookingId}_customer_${Date.now()}`,
        tags: ['booking', 'customer', `booking_${bookingId}`],
        transformation: [
          { width: 1200, height: 900, crop: 'limit' }, // Maintain aspect ratio but limit size
          { quality: 'auto', fetch_format: 'auto' },
        ],
      });

      return {
        url: result.secure_url,
        public_id: result.public_id,
      };
    } catch (error) {
      throw new Error(`Failed to upload booking image: ${error}`);
    }
  }

  /**
   * Extract public_id from Cloudinary URL
   */
  extractPublicIdFromUrl(url: string): string | null {
    try {
      // Match Cloudinary URL pattern and extract public_id
      const match = url.match(/\/v\d+\/(.+)\.(jpg|jpeg|png|gif|webp|svg)$/i);
      return match ? match[1] : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Validate Cloudinary configuration
   */
  validateConfiguration(): boolean {
    const { cloud_name, api_key, api_secret } = cloudinary.config();
    return !!(cloud_name && api_key && api_secret);
  }

  /**
   * Get folder contents
   */
  async getFolderContents(folderPath: string): Promise<any> {
    try {
      const result = await cloudinary.api.resources({
        type: 'upload',
        prefix: folderPath,
        max_results: 100,
      });
      return result;
    } catch (error) {
      throw new Error(`Failed to get folder contents: ${error}`);
    }
  }

  /**
   * Create a signed upload URL for direct client uploads
   */
  generateSignedUploadUrl(options: CloudinaryUploadOptions = {}): {
    url: string;
    signature: string;
    timestamp: number;
    api_key: string;
  } {
    const timestamp = Math.round(new Date().getTime() / 1000);
    const params = {
      timestamp,
      ...options,
    };

    const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);

    return {
      url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      signature,
      timestamp,
      api_key: process.env.CLOUDINARY_API_KEY!,
    };
  }

  /**
   * List images with pagination
   */
  async listImages(
    paginationParams: any,
    folder?: string,
    resourceType: string = 'image',
    searchTerm?: string
  ): Promise<{ images: any[]; pagination: any }> {
    try {
      const { page = 1, limit = 20 } = paginationParams;
      const maxResults = Math.min(limit, 500); // Cloudinary API limit

      let expression = `resource_type:${resourceType}`;
      
      if (folder) {
        expression += ` AND folder:${folder}`;
      }
      
      if (searchTerm) {
        expression += ` AND filename:*${searchTerm}*`;
      }

      const result: any = await cloudinary.search
        .expression(expression)
        .sort_by('created_at', 'desc')
        .max_results(maxResults)
        .execute();

      const images = (result.resources || []).map((resource: any) => ({
        public_id: resource.public_id,
        url: resource.secure_url,
        width: resource.width,
        height: resource.height,
        format: resource.format,
        bytes: resource.bytes,
        created_at: resource.created_at,
        folder: resource.folder,
        filename: resource.filename
      }));

      // Since Cloudinary doesn't provide total count easily, we estimate
      const hasNext = result.next_cursor !== undefined;
      const total = hasNext ? page * limit + 1 : (page - 1) * limit + images.length;
      const totalPages = Math.ceil(total / limit);

      const pagination = {
        page,
        limit,
        total,
        totalPages,
        hasNext,
        hasPrev: page > 1
      };

      return { images, pagination };
    } catch (error) {
      logError(error as Error, { context: 'listing images from Cloudinary:'});
      throw new Error('Failed to list images');
    }
  }

  /**
   * Get upload statistics
   */
  async getUploadStats(): Promise<any> {
    try {
      // Get basic usage stats
      const usage = await cloudinary.api.usage();
      
      // Get recent uploads (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentUploads: any = await cloudinary.search
        .expression(`created_at>=${thirtyDaysAgo.toISOString().split('T')[0]}`)
        .sort_by('created_at', 'desc')
        .max_results(500)
        .execute();

      // Group by folder
      const folderStats: { [key: string]: number } = {};
      (recentUploads.resources || []).forEach((resource: any) => {
        const folder = resource.folder || 'root';
        folderStats[folder] = (folderStats[folder] || 0) + 1;
      });

      return {
        usage: {
          credits: usage.credits,
          used_percent: usage.used_percent,
          limit: usage.limit
        },
        storage: {
          used_bytes: usage.storage?.used || 0,
          used_mb: Math.round((usage.storage?.used || 0) / (1024 * 1024)),
          limit_bytes: usage.storage?.limit || 0
        },
        recent_uploads: {
          total: recentUploads.total_count || 0,
          last_30_days: (recentUploads.resources || []).length,
          by_folder: folderStats
        },
        transformations: {
          used: usage.transformations?.used || 0,
          limit: usage.transformations?.limit || 0
        }
      };
    } catch (error) {
      logError(error as Error, { context: 'Error getting upload stats from Cloudinary:' });
      throw new Error('Failed to get upload statistics');
    }
  }
}

export default new CloudinaryService();