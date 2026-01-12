import { Request, Response, NextFunction } from 'express';
import { organizationService } from './organization.service';
import { AppError } from '../../errors/AppError';

export class OrganizationController {
  /**
   * Register a new organization
   * POST /api/v1/organizations/register
   */
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, phone, website, ownerName, ownerEmail, ownerPassword, slug, plan } = req.body;

      const result = await organizationService.createOrganization({
        name,
        email,
        phone,
        website,
        ownerName,
        ownerEmail,
        ownerPassword,
        slug,
        plan,
      });

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get organization by slug
   * GET /api/v1/organizations/slug/:slug
   */
  async getBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const { slug } = req.params;
      const organization = await organizationService.getOrganizationBySlug(slug);
      res.json({ success: true, data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current organization details
   * GET /api/v1/organizations/me
   */
  async getCurrentOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = (req as any).organizationId;
      if (!organizationId) throw AppError.badRequest('Organization context required');

      const organization = await organizationService.getOrganization(organizationId);
      res.json({ success: true, data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update organization settings
   * PATCH /api/v1/organizations/me
   */
  async updateOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = (req as any).organizationId;
      if (!organizationId) throw AppError.badRequest('Organization context required');

      const { name, email, phone, website, timezone, currency, dateFormat } = req.body;

      const organization = await organizationService.updateOrganization(organizationId, {
        name,
        email,
        phone,
        website,
        timezone,
        currency,
        dateFormat,
      });

      res.json({ success: true, data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get usage statistics
   * GET /api/v1/organizations/me/usage
   */
  async getUsageStats(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = (req as any).organizationId;
      if (!organizationId) throw AppError.badRequest('Organization context required');

      const stats = await organizationService.getUsageStats(organizationId);
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Regenerate API key
   * POST /api/v1/organizations/me/api-key/regenerate
   */
  async regenerateApiKey(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = (req as any).organizationId;
      if (!organizationId) throw AppError.badRequest('Organization context required');

      const result = await organizationService.regenerateApiKey(organizationId);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Invite a user to the organization
   * POST /api/v1/organizations/me/invitations
   */
  async inviteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const organizationId = (req as any).organizationId;
      const userId = (req as any).user?.id;
      if (!organizationId) throw AppError.badRequest('Organization context required');
      if (!userId) throw AppError.unauthorized('User ID required');

      const { email, roleId } = req.body;

      const result = await organizationService.inviteUser(organizationId, {
        email,
        roleId,
        invitedBy: userId,
      });

      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Accept an invitation
   * POST /api/v1/organizations/invitations/:token/accept
   */
  async acceptInvitation(req: Request, res: Response, next: NextFunction) {
    try {
      const { token } = req.params;
      const { password, name } = req.body;

      const result = await organizationService.acceptInvitation(token, password, name);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get organization by ID (Admin)
   * GET /api/v1/admin/organizations/:id
   */
  async getOrganizationById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const organization = await organizationService.getOrganization(Number(id));
      res.json({ success: true, data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update organization details (Super Admin)
   * PUT /api/v1/admin/organizations/:id
   */
  async updateOrganizationById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id);

      const { name, email, phone, website, timezone, currency, dateFormat } = req.body;

      const organization = await organizationService.updateOrganization(id, {
        name,
        email,
        phone,
        website,
        timezone,
        currency,
        dateFormat,
      });

      res.json({
        success: true,
        message: 'Organization updated successfully',
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update organization plan (Admin)
   * PATCH /api/v1/admin/organizations/:id/plan
   */
  async updatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { planId } = req.body;

      const organization = await organizationService.updatePlan(Number(id), planId);
      res.json({
        success: true,
        message: 'Organization plan updated successfully',
        data: organization,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all organizations (Super Admin)
   * GET /api/v1/admin/organizations
   */
  async listOrganizations(req: Request, res: Response, next: NextFunction) {
    try {
      const { page = 1, limit = 20, search } = req.query;
      const organizations = await organizationService.listOrganizations(
        Number(page),
        Number(limit),
        search as string
      );
      res.json({ success: true, data: organizations });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Suspend organization (Super Admin)
   * POST /api/v1/admin/organizations/:id/suspend
   */
  async suspendOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const organization = await organizationService.suspendOrganization(Number(id), reason || 'Suspended by admin');
      res.json({ success: true, data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reactivate suspended organization (Super Admin)
   * POST /api/v1/admin/organizations/:id/reactivate
   */
  async reactivateOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const organization = await organizationService.reactivateOrganization(Number(id));
      res.json({ success: true, data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Disable organization (Super Admin)
   * POST /api/v1/admin/organizations/:id/disable
   */
  async disable(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const organization = await organizationService.disableOrganization(Number(id));
      res.json({ success: true, message: 'Organization disabled successfully', data: organization });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Enable organization (Super Admin)
   * POST /api/v1/admin/organizations/:id/enable
   */
  async enable(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const organization = await organizationService.enableOrganization(Number(id));
      res.json({ success: true, message: 'Organization enabled successfully', data: organization });
    } catch (error) {
      next(error);
    }
  }
}

export const organizationController = new OrganizationController();
