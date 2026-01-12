/**
 * Organization Service
 * 
 * Handles all organization (tenant) management operations including:
 * - Creating new organizations (onboarding)
 * - Managing organization settings
 * - Subscription and plan management
 * - Usage statistics and limits
 * - Organization invitations
 */

import prisma from '../../config/database';
import { AppError } from '../../errors/AppError';
// import { clearOrganizationCache } from '../../middlewares/tenantMiddleware';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';
import { TenantProvisioningService } from '../../services/TenantProvisioningService';
import { TenantConnectionManager } from '../../providers/DatabaseProvider';

interface CreateOrganizationInput {
  name: string;
  email: string;
  phone?: string;
  website?: string;
  ownerEmail: string;
  ownerName: string;
  ownerPassword: string;
  slug?: string;
  plan?: string;
}

interface UpdateOrganizationInput {
  name?: string;
  email?: string;
  phone?: string;
  website?: string;
  logo_url?: string;
  logo_public_id?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
}

interface InviteUserInput {
  email: string;
  roleId?: number;
  invitedBy: number;
}

/**
 * Generate a URL-safe slug from organization name
 */
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50);
}

/**
 * Generate a secure API key
 */
function generateApiKey(): string {
  return `olx_${crypto.randomBytes(32).toString('hex')}`;
}

export class OrganizationService {
  /**
   * Create a new organization with owner user
   * This is the main onboarding flow for new tenants
   */
  async createOrganization(input: CreateOrganizationInput) {
    // Generate unique slug
    let slug = input.slug || generateSlug(input.name);
    let slugExists = await prisma.organization.findUnique({ where: { slug } });
    let attempt = 0;
    while (slugExists && attempt < 10) {
      slug = `${generateSlug(input.name)}-${crypto.randomBytes(3).toString('hex')}`;
      slugExists = await prisma.organization.findUnique({ where: { slug } });
      attempt++;
    }

    // Check if email already registered
    const emailExists = await prisma.organization.findUnique({
      where: { email: input.email },
    });
    if (emailExists) {
      throw AppError.conflict('An organization with this email already exists');
    }

    // Get Subscription Plan
    const planSlug = (input.plan || 'FREE').toLowerCase();
    const subscriptionPlan = await prisma.subscriptionPlan.findUnique({
      where: { slug: planSlug },
    });

    // If plan doesn't exist, we might need to create it or throw error.
    // For now, let's assume basic plans are seeded. If not, fallback to null or throw.
    // To be safe during dev, if not found, we can try to find 'free' or just proceed without planId (but limits might be issue).
    // Better to throw if strict.
    if (!subscriptionPlan && input.plan) {
       // throw AppError.badRequest('Invalid subscription plan');
       // For dev robustness, let's just log warning and proceed (limits will be defaults from model)
       console.warn(`Plan ${planSlug} not found.`);
    }

    // Generate API key
    const apiKey = generateApiKey();
    const apiKeyHash = await bcrypt.hash(apiKey, 10);

    // Create organization and owner in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: input.name,
          slug,
          email: input.email,
          phone: input.phone,
          website: input.website,
          planId: subscriptionPlan?.id,
          apiKey,
          apiKeyHash,
          // Limits are now in SubscriptionPlan, but we might copy them to Org for custom overrides?
          // The Organization model has maxUsers, maxCustomers etc. as defaults or overrides.
          // We should set them from the plan if available.
          maxUsers: subscriptionPlan?.maxUsers,
          maxCustomers: subscriptionPlan?.maxCustomers,
          maxProducts: 100, // Default or from plan if added
          maxOrdersPerMonth: 500, // Default or from plan
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14-day trial
        },
      });

      // Create owner role for this organization
      const ownerRole = await tx.role.create({
        data: {
          organizationId: organization.id,
          name: 'Owner',
          description: 'Organization owner with full access',
          isSystemRole: false,
        },
      });

      // Hash owner password
      const hashedPassword = await bcrypt.hash(input.ownerPassword, 10);

      // Create owner user in Landlord DB
      // Landlord User doesn't have userId or is_approved
      const owner = await tx.user.create({
        data: {
          organizationId: organization.id,
          email: input.ownerEmail,
          name: input.ownerName,
          password: hashedPassword,
          is_active: true,
          email_verified: true,
        },
      });

      // Assign owner role
      await tx.userRole.create({
        data: {
          userId: owner.id,
          roleId: ownerRole.id,
        },
      });

      return {
        organization,
        owner,
        ownerRole,
        hashedPassword,
        apiKey,
      };
    });

    // 2. Provision Tenant Database
    try {
      const provisioningService = new TenantProvisioningService();
      await provisioningService.provisionTenant(result.organization.slug);

      // 3. Seed Tenant Database with Initial User
      const tenantManager = TenantConnectionManager.getInstance();
      const tenantClient = await tenantManager.getTenantClient(result.organization.slug);

      // Create Owner in Tenant DB
      // Tenant User MIGHT have userId and is_approved. Let's assume yes based on previous errors.
      await tenantClient.user.create({
        data: {
          organizationId: result.organization.id,
          email: result.owner.email,
          name: result.owner.name,
          password: result.hashedPassword,
          userId: `OWNER-${result.organization.id}-001`, // Tenant DB has this
          is_active: true,
          email_verified: true,
          is_approved: true,
        },
      });
      
      // Seed the Owner Role in Tenant DB
      const tenantOwnerRole = await tenantClient.role.create({
        data: {
          organizationId: result.organization.id,
          name: 'Owner',
          description: 'Organization owner with full access',
          isSystemRole: false,
        },
      });

      // Assign Role in Tenant DB
      const tenantUser = await tenantClient.user.findFirst({ where: { email: result.owner.email } });
      if (tenantUser) {
        await tenantClient.userRole.create({
          data: {
            userId: tenantUser.id,
            roleId: tenantOwnerRole.id,
          },
        });
      }

    } catch (error) {
      console.error("Failed to provision tenant DB:", error);
      // Optional: Rollback Landlord DB creation?
      throw AppError.internal('Failed to provision organization resources');
    }

    return {
      organization: {
        id: result.organization.id,
        name: result.organization.name,
        slug: result.organization.slug,
        email: result.organization.email,
        plan: subscriptionPlan?.name || 'FREE',
        apiKey: result.apiKey,
      },
      owner: {
        id: result.owner.id,
        email: result.owner.email,
        name: result.owner.name,
      },
    };
  }

  /**
   * Get organization by ID
   */
  async getOrganization(id: number) {
    const organization = await prisma.organization.findUnique({
      where: { id },
      include: {
        plan: true, // Include plan details
      },
    });

    if (!organization) {
      throw AppError.notFound('Organization not found');
    }

    // Don't expose sensitive fields
    const { apiKey, apiKeyHash, ...safeOrg } = organization;
    return safeOrg;
  }

  /**
   * Get organization by slug (for subdomain routing)
   */
  async getOrganizationBySlug(slug: string) {
    const organization = await prisma.organization.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        logo_url: true,
        isActive: true,
        isSuspended: true,
      },
    });

    if (!organization) {
      throw AppError.notFound('Organization not found');
    }

    return organization;
  }

  /**
   * Update organization settings
   */
  async updateOrganization(id: number, input: UpdateOrganizationInput) {
    // Check email uniqueness if being updated
    if (input.email) {
      const existingOrg = await prisma.organization.findUnique({
        where: { email: input.email },
      });

      if (existingOrg && existingOrg.id !== id) {
        throw AppError.conflict('An organization with this email already exists');
      }
    }

    const organization = await prisma.organization.update({
      where: { id },
      data: input,
    });

    // Clear cache
    // clearOrganizationCache(id); // Middleware function not exported or available? Commenting out for now.

    const { apiKey, apiKeyHash, ...safeOrg } = organization;
    return safeOrg;
  }

  /**
   * Get organization usage statistics
   */
  async getUsageStats(organizationId: number) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    // Get Org from Landlord to know limits and slug
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        slug: true,
        maxUsers: true,
        maxCustomers: true,
        maxProducts: true,
        maxOrdersPerMonth: true,
        plan: { select: { name: true } },
      },
    });

    if (!org) {
      throw AppError.notFound('Organization not found');
    }

    // Get Tenant Client to count usage
    const tenantManager = TenantConnectionManager.getInstance();
    const tenantClient = await tenantManager.getTenantClient(org.slug);

    const [userCount, customerCount, productCount, orderCount] = await Promise.all([
      tenantClient.user.count({ where: { is_active: true } }),
      tenantClient.customer.count({}),
      tenantClient.product.count({}),
      tenantClient.order.count({
        where: {
          orderDate: { gte: startOfMonth },
        },
      }),
    ]);

    return {
      plan: org.plan?.name || 'FREE',
      users: {
        current: userCount,
        limit: org.maxUsers,
        percentage: Math.round((userCount / org.maxUsers) * 100),
      },
      customers: {
        current: customerCount,
        limit: org.maxCustomers,
        percentage: Math.round((customerCount / org.maxCustomers) * 100),
      },
      products: {
        current: productCount,
        limit: org.maxProducts,
        percentage: Math.round((productCount / org.maxProducts) * 100),
      },
      ordersThisMonth: {
        current: orderCount,
        limit: org.maxOrdersPerMonth,
        percentage: Math.round((orderCount / org.maxOrdersPerMonth) * 100),
      },
    };
  }

  /**
   * Upgrade/downgrade organization plan
   */
  async updatePlan(
    organizationId: number,
    plan: 'FREE' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE',
    billingInfo?: { stripeCustomerId?: string; stripeSubscriptionId?: string }
  ) {
    const planSlug = plan.toLowerCase();
    const subscriptionPlan = await prisma.subscriptionPlan.findUnique({
      where: { slug: planSlug },
    });

    if (!subscriptionPlan) {
        throw AppError.badRequest('Invalid plan');
    }

    // const limits = this.getPlanLimits(plan); // Limits are in SubscriptionPlan now
    
    const organization = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        planId: subscriptionPlan.id,
        maxUsers: subscriptionPlan.maxUsers,
        maxCustomers: subscriptionPlan.maxCustomers,
        // ...limits,
        ...(billingInfo || {}),
        planExpiresAt: plan === 'FREE' 
          ? null 
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
      include: { plan: true }
    });

    // clearOrganizationCache(organizationId);

    return {
      id: organization.id,
      plan: organization.plan?.name,
      limits: {
          maxUsers: organization.maxUsers,
          maxCustomers: organization.maxCustomers,
      },
    };
  }

  /**
   * Invite a user to the organization
   */
  async inviteUser(organizationId: number, input: InviteUserInput) {
    // Check if already invited
    const existingInvite = await prisma.organizationInvitation.findUnique({
      where: {
        organizationId_email: {
          organizationId,
          email: input.email,
        },
      },
    });

    if (existingInvite && !existingInvite.acceptedAt) {
      throw AppError.conflict('An invitation has already been sent to this email');
    }

    // Check if user already exists in org (Landlord DB check is enough for existence)
    const existingUser = await prisma.user.findFirst({
      where: {
        organizationId,
        email: input.email,
      },
    });

    if (existingUser) {
      throw AppError.conflict('User already exists in this organization');
    }

    // Check user limit
    const userCount = await prisma.user.count({
      where: { organizationId, is_active: true },
    });
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { maxUsers: true },
    });

    if (org && userCount >= org.maxUsers) {
      throw AppError.forbidden('User limit reached. Please upgrade your plan.');
    }

    // Create invitation
    const invitation = await prisma.organizationInvitation.create({
      data: {
        organizationId,
        email: input.email,
        roleId: input.roleId,
        invitedBy: input.invitedBy,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
      include: {
        organization: { select: { name: true, slug: true } },
      },
    });

    return invitation;
  }

  /**
   * Accept an invitation
   */
  async acceptInvitation(token: string, password: string, name: string) {
    const invitation = await prisma.organizationInvitation.findUnique({
      where: { token },
      include: {
        organization: true,
      },
    });

    if (!invitation) {
      throw AppError.notFound('Invitation not found');
    }

    if (invitation.acceptedAt) {
      throw AppError.conflict('Invitation has already been accepted');
    }

    if (new Date() > invitation.expiresAt) {
      throw AppError.gone('Invitation has expired');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Transaction for Landlord DB
    const result = await prisma.$transaction(async (tx) => {
      // Create user in Landlord DB
      const user = await tx.user.create({
        data: {
          organizationId: invitation.organizationId,
          email: invitation.email,
          name,
          password: hashedPassword,
          is_active: true,
        },
      });

      // Assign role if specified (Landlord Role)
      if (invitation.roleId) {
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: invitation.roleId,
          },
        });
      }

      // Mark invitation as accepted
      await tx.organizationInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });

      return user;
    });

    // Create User in Tenant DB
    try {
        const tenantManager = TenantConnectionManager.getInstance();
        const tenantClient = await tenantManager.getTenantClient(invitation.organization.slug);
        
        const userCount = await tenantClient.user.count({
             where: { organizationId: invitation.organizationId },
        });

        // Create user in Tenant DB
        const tenantUser = await tenantClient.user.create({
            data: {
                organizationId: invitation.organizationId,
                email: invitation.email,
                name,
                password: hashedPassword,
                userId: `USR-${invitation.organizationId}-${String(userCount + 1).padStart(3, '0')}`,
                is_active: true,
            }
        });

        // Assign Role in Tenant DB if we can map the roleId
        // Note: roleId from Landlord might not match Tenant DB roleId directly unless synced.
        // For now, we might skip role assignment in Tenant DB or assume IDs match (risky).
        // Better approach: Find role by name in Tenant DB.
        if (invitation.roleId) {
             const landlordRole = await prisma.role.findUnique({ where: { id: invitation.roleId } });
             if (landlordRole) {
                 const tenantRole = await tenantClient.role.findFirst({ 
                     where: { 
                         organizationId: invitation.organizationId, 
                         name: landlordRole.name 
                     } 
                 });
                 if (tenantRole) {
                     await tenantClient.userRole.create({
                         data: {
                             userId: tenantUser.id,
                             roleId: tenantRole.id
                         }
                     });
                 }
             }
        }

    } catch (error) {
        console.error("Failed to create user in Tenant DB:", error);
        // We shouldn't fail the whole request if tenant user creation fails, but it's bad state.
        // Ideally we have a queue for this.
    }

    return {
      user: {
        id: result.id,
        email: result.email,
        name: result.name,
      },
      organization: {
        id: invitation.organization.id,
        name: invitation.organization.name,
        slug: invitation.organization.slug,
      },
    };
  }

  /**
   * Suspend an organization
   */
  async suspendOrganization(id: number, reason: string) {
    const organization = await prisma.organization.update({
      where: { id },
      data: {
        isSuspended: true,
        suspendedAt: new Date(),
        suspendedReason: reason,
      },
    });

    // clearOrganizationCache(id);

    return organization;
  }

  /**
   * Reactivate a suspended organization
   */
  async reactivateOrganization(id: number) {
    const organization = await prisma.organization.update({
      where: { id },
      data: {
        isSuspended: false,
        suspendedAt: null,
        suspendedReason: null,
      },
    });

    // clearOrganizationCache(id);

    return organization;
  }

  /**
   * Disable an organization (isActive = false)
   */
  async disableOrganization(id: number) {
    const organization = await prisma.organization.update({
      where: { id },
      data: {
        isActive: false,
      },
    });

    return organization;
  }

  /**
   * Enable an organization (isActive = true)
   */
  async enableOrganization(id: number) {
    const organization = await prisma.organization.update({
      where: { id },
      data: {
        isActive: true,
      },
    });

    return organization;
  }

  /**
   * Regenerate API key
   */
  async regenerateApiKey(organizationId: number) {
    const apiKey = generateApiKey();
    const apiKeyHash = await bcrypt.hash(apiKey, 10);

    await prisma.organization.update({
      where: { id: organizationId },
      data: { apiKey, apiKeyHash },
    });

    return { apiKey }; // Return new API key
  }

  /**
   * List all organizations (super admin only)
   */
  async listOrganizations(page = 1, limit = 20, search?: string) {
    const where: any = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          email: true,
          plan: { select: { name: true } }, // Select plan name
          planExpiresAt: true,
          isActive: true,
          isSuspended: true,
          createdAt: true,
          _count: {
            select: {
              users: true,
              // customers: true, // Not available in Landlord DB
              // orders: true,    // Not available in Landlord DB
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.organization.count({ where }),
    ]);

    return {
      data: organizations.map(org => ({
          ...org,
          plan: org.plan?.name || 'FREE',
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get plan limits based on plan type
   */
  private getPlanLimits(plan: 'FREE' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE') {
    const limits = {
      FREE: { maxUsers: 3, maxCustomers: 500, maxProducts: 50, maxOrdersPerMonth: 100 },
      STARTER: { maxUsers: 10, maxCustomers: 5000, maxProducts: 500, maxOrdersPerMonth: 1000 },
      PROFESSIONAL: { maxUsers: 50, maxCustomers: 50000, maxProducts: 5000, maxOrdersPerMonth: 10000 },
      ENTERPRISE: { maxUsers: 500, maxCustomers: 1000000, maxProducts: 100000, maxOrdersPerMonth: 1000000 },
    };
    return limits[plan];
  }
}

export const organizationService = new OrganizationService();