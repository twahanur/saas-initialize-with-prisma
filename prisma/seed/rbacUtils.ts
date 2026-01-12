import { PrismaClient } from "@prisma/client";

// Comprehensive permissions for the CRM system
export const ALL_PERMISSIONS = [
  // Platform Management (Super Admin only)
  "platform.manage",
  "platform.view.analytics",
  "platform.view.all.organizations",
  "platform.view.system.stats",
  "platform.manage.billing",
  "platform.manage.subscriptions",

  // Organization Management
  "organizations.create",
  "organizations.view",
  "organizations.view.own",
  "organizations.update",
  "organizations.update.own",
  "organizations.delete",
  "organizations.manage.settings",
  "organizations.manage.billing",
  "organizations.manage.subscription",
  "organizations.view.usage.stats",
  "organizations.manage.api.keys",

  // User Management
  "users.create",
  "users.view",
  "users.view.own.org",
  "users.update",
  "users.delete",
  "users.approve",
  "users.manage.roles",
  "users.manage.permissions",
  "users.view.reports",
  "users.assign.teams",
  "users.manage.commission.rates",
  "users.invite",
  "users.deactivate",

  // Team Management
  "teams.create",
  "teams.view",
  "teams.view.own",
  "teams.update",
  "teams.delete",
  "teams.manage.members",
  "teams.assign.targets",
  "teams.view.performance",
  "teams.manage.hierarchy",

  // Product Management
  "products.create",
  "products.view",
  "products.update",
  "products.delete",
  "products.manage.categories",
  "products.manage.subcategories",
  "products.import",
  "products.export",
  "products.manage.inventory",
  "products.manage.pricing",
  "products.view.analytics",

  // Category & Subcategory Management
  "categories.create",
  "categories.view",
  "categories.update",
  "categories.delete",
  "categories.manage",

  "subcategories.create",
  "subcategories.view",
  "subcategories.update",
  "subcategories.delete",
  "subcategories.manage",

  // Package Management
  "packages.create",
  "packages.view",
  "packages.update",
  "packages.delete",
  "packages.manage",

  // Customer Management
  "customers.create",
  "customers.view",
  "customers.view.own",
  "customers.view.assigned",
  "customers.view.team",
  "customers.update",
  "customers.delete",
  "customers.assign",
  "customers.assign.agents",
  "customers.view.analytics",
  "customers.export",
  "customers.import",
  "customers.view.reports",

  // Customer Addresses
  "addresses.create",
  "addresses.view",
  "addresses.update",
  "addresses.delete",

  // Contact Management
  "contacts.create",
  "contacts.view",
  "contacts.view.own",
  "contacts.view.history",
  "contacts.update",
  "contacts.delete",
  "contacts.log.outcomes",

  // Order Management
  "orders.create",
  "orders.view",
  "orders.view.own",
  "orders.view.team",
  "orders.update",
  "orders.delete",
  "orders.manage.status",
  "orders.export",
  "orders.view.analytics",

  // Commission Management
  "commissions.create",
  "commissions.view",
  "commissions.view.own",
  "commissions.calculate",
  "commissions.approve",
  "commissions.export",
  
  // Sales Management
  "sales.view.dashboard",
  "sales.view.analytics",
  "sales.manage.targets",

  // Allocation Management
  "allocations.create",
  "allocations.view",
  "allocations.view.own",
  "allocations.view.reports",
  "allocations.update",
  "allocations.delete",
  "allocations.assign.customers",
  "allocations.assign.leads",
  "allocations.distribute",
  "allocations.auto.distribute",
  "allocations.accept.reject",
  "allocations.view.performance",
  "allocations.manage.batches",
  "allocations.reports.view.own",

  // Group Management
  "groups.create",
  "groups.view",
  "groups.update",
  "groups.delete",
  "groups.manage.members",
  "groups.assign.customers",
  "groups.manage.leaders",

  // Report Management
  "reports.view",
  "reports.view.own",
  "reports.view.own.team",
  "reports.team",
  "reports.agent",
  "reports.create",
  "reports.export",
  "reports.schedule",
  "reports.generate",

  // Analytics
  "analytics.view.own",
  "analytics.view.dashboard",
  "analytics.view.detailed",

  // Dashboard
  "dashboard.view",

  // Role Management
  "roles.create",
  "roles.view",
  "roles.update",
  "roles.delete",
  "roles.assign",
  "roles.manage.permissions",
  "roles.manage",

  // Permission Management
  "permissions.view",
  "permissions.assign",
  "permissions.manage",

  // Settings Management
  "settings.view",
  "settings.view.own.org",
  "settings.update.own.org",
  "settings.manage.general",
  "settings.manage.security",
  "settings.manage.notifications",
  "settings.manage.integrations",

  // Target Management
  "targets.create",
  "targets.view",
  "targets.assign",
  "targets.track.progress",

  // Notification Management
  "notifications.create",
  "notifications.view",
  "notifications.view.own",
  "notifications.send",
  "notifications.manage.templates",
  "notifications.push.subscribe",
  "notifications.schedule",

  // Reminder Management
  "reminders.create",
  "reminders.view.own",
  "reminders.update",
  "reminders.delete",

  // Audit Management
  "audit.view",
  "audit.view.own",
  "audit.export",

  // Image/Media Management
  "images.view",
  "images.upload",
  "images.delete",

  // Attendance Management
  "attendance.create",
  "attendance.view",
  "attendance.view.own",
  "attendance.view.team",
  "attendance.manage",
  "attendance.export",
  "attendance.mark",
  "attendance.reports",

  // Complaint Management
  "complaints.create",
  "complaints.view",
  "complaints.view.own",
  "complaints.update",
  "complaints.delete",
  "complaints.assign",
  "complaints.resolve",
  "complain.create",
  "complain.view.own",
  "complain.update",

  // Courier & Logistics
  "courier.create",
  "courier.view",
  "courier.update",
  "courier.delete",
  "courier.track",
  "courier.manage.providers",
  "pathao.create",
  "pathao.view",
  "pathao.update",
  "pathao.delete",

  // Data Management
  "data.export",
  "data.import",
  "data.backup",
  "data.restore",

  // System Administration
  "system.view.status",
  "system.manage.maintenance",
  "system.manage.cache",
  "system.view.logs",

  // Integration Management
  "integrations.view",
  "integrations.manage",
  "integrations.configure",
  "api.manage.keys",

  // Billing & Subscription
  "billing.view",
  "billing.view.own.org",
  "billing.manage",
  "billing.export",
  "subscription.view",
  "subscription.manage",
];

// Predefined role templates
export const ROLE_TEMPLATES = {
  SUPER_ADMIN: {
    name: "SUPER_ADMIN",
    description: "Super Administrator with all permissions",
    permissions: ALL_PERMISSIONS,
    isSystemRole: true,
  },
  
  ADMIN: {
    name: "ADMIN",
    description: "Organization Administrator with full organization permissions",
    permissions: ALL_PERMISSIONS.filter(key => !key.startsWith('platform.')),
    isSystemRole: false,
  },
  
  TEAM_LEADER: {
    name: "TEAM_LEADER",
    description: "Team Leader with management permissions",
    permissions: [
      // Allocation and team management
      "allocations.create",
      "allocations.view",
      "allocations.update",
      "allocations.distribute",
      "allocations.accept.reject",
      "allocations.manage.batches",
      "allocations.view.reports",
      "allocations.reports.view.own",
      "allocations.auto.distribute",
      
      // Group management
      "groups.create",
      "groups.view",
      "groups.update",
      "groups.delete", 
      "groups.manage.members",
      "groups.assign.customers",
      "groups.manage.leaders",
      
      // Team management
      "teams.view.own",
      "teams.manage.members",
      "teams.view.performance",
      
      // Customer management (team level)
      "customers.view",
      "customers.view.team",
      "customers.view.assigned",
      "customers.assign.agents",
      "customers.update",
      "customers.view.reports",
      
      // Order and contact management
      "orders.view",
      "orders.view.team",
      "orders.create",
      "orders.update",
      "contacts.create",
      "contacts.view",
      "contacts.update",
      "contacts.log.outcomes",
      
      // Commission and reports (team level)
      "commissions.view.own",
      "commissions.view",
      "reports.view.own.team",
      "reports.team",
      "reports.agent",
      "reports.generate",
      
      // User and product viewing
      "users.view.own.org",
      "products.view",
      "categories.view",
      "subcategories.view",
      
      // Attendance and notifications
      "attendance.view",
      "attendance.manage",
      "attendance.reports",
      "notifications.view",
      "notifications.create",
      
      // Target and performance management
      "targets.create",
      "targets.view",
      "targets.assign",
      "targets.track.progress",
      
      // Analytics (own team)
      "analytics.view.own",
      "dashboard.view",
      
      // Basic media and settings
      "images.view",
      "images.upload",
      "addresses.view",
      "settings.view",
    ],
    isSystemRole: false,
  },
  
  AGENT: {
    name: "AGENT",
    description: "Agent with operational permissions",
    permissions: [
      // Customer management (assigned only)
      "customers.view.assigned",
      "customers.update",
      
      // Order management (own)
      "orders.create",
      "orders.view.own",
      "orders.update",
      
      // Allocation (own)
      "allocations.view.own",
      "allocations.accept.reject",
      
      // Contact management
      "contacts.create",
      "contacts.view.own",
      "contacts.log.outcomes",
      "contacts.view.history",
      
      // Commission (own)
      "commissions.view.own",
      
      // Product viewing
      "products.view",
      "categories.view",
      "subcategories.view",
      
      // Attendance (own)
      "attendance.create",
      "attendance.view.own",
      "attendance.mark",
      
      // Notifications (own)
      "notifications.view.own",
      "notifications.push.subscribe",
      
      // Complain management
      "complain.create",
      "complain.view.own",
      "complain.update",
      
      // Media upload
      "images.upload",
      "images.view",
      
      // Addresses (basic)
      "addresses.view",
      "addresses.create",
      
      // Reminders
      "reminders.view.own",
      "reminders.create",
      
      // Audit (own)
      "audit.view.own",
      
      // Settings (view)
      "settings.view",
      
      // Basic reporting
      "reports.view.own",
    ],
    isSystemRole: false,
  },
};

export class RBACUtils {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Upsert permissions into the database
   */
  async upsertPermissions(keys: string[] = ALL_PERMISSIONS) {
    const created: any[] = [];
    for (const key of keys) {
      const permission = await this.prisma.permission.upsert({
        where: { key },
        update: {},
        create: {
          key,
          name: key.replace(/\./g, " ").toUpperCase(),
          description: `Permission for ${key}`,
        },
      });
      created.push(permission);
    }
    return created;
  }

  /**
   * Create a role system-wide
   */
  async createRole(
    roleTemplate: typeof ROLE_TEMPLATES[keyof typeof ROLE_TEMPLATES]
  ) {
    // For system roles, first check if it exists
    const existingRole = await this.prisma.role.findFirst({
      where: {
        name: roleTemplate.name,
      },
    });

    if (existingRole) {
      // Update existing role
      const role = await this.prisma.role.update({
        where: { id: existingRole.id },
        data: {
          description: roleTemplate.description,
          isSystemRole: roleTemplate.isSystemRole,
        },
      });

      // Get permissions for this role
      const permissions = await this.prisma.permission.findMany({
        where: {
          key: {
            in: roleTemplate.permissions,
          },
        },
      });

      // Clear existing permissions and add new ones
      await this.prisma.rolePermission.deleteMany({
        where: { roleId: role.id },
      });

      // Add permissions to role
      for (const permission of permissions) {
        await this.prisma.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId: permission.id,
          },
        });
      }

      return { role, permissionCount: permissions.length };
    }

    // Create new role
    const role = await this.prisma.role.create({
      data: {
        name: roleTemplate.name,
        description: roleTemplate.description,
        isSystemRole: roleTemplate.isSystemRole,
      },
    });

    // Get permissions for this role
    const permissions = await this.prisma.permission.findMany({
      where: {
        key: {
          in: roleTemplate.permissions,
        },
      },
    });

    // Clear existing permissions and add new ones
    await this.prisma.rolePermission.deleteMany({
      where: { roleId: role.id },
    });

    // Add permissions to role
    for (const permission of permissions) {
      await this.prisma.rolePermission.create({
        data: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }

    return { role, permissionCount: permissions.length };
  }

  /**
   * Create all standard roles for an organization
   */
  async createStandardRoles() {
    const results = [];
    
    for (const [templateName, template] of Object.entries(ROLE_TEMPLATES)) {
      const result = await this.createRole(template);
      results.push({
        template: templateName,
        role: result.role,
        permissionCount: result.permissionCount,
      });
    }
    
    return results;
  }

  /**
   * Assign role to user
   */
  async assignRoleToUser(userId: number, roleId: number) {
    return await this.prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
      update: {},
      create: {
        userId,
        roleId,
      },
    });
  }

  /**
   * Get role by name
   */
  async getRoleByName(name: string) {
    return await this.prisma.role.findFirst({
      where: {
        name,
      },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }

  /**
   * Complete system-wide RBAC setup
   */
  async setupSystemRBAC() {
    console.log('Setting up system-wide RBAC...');
    
    // Ensure all permissions exist
    await this.upsertPermissions();
    
    // Create SUPER_ADMIN role
    const roles = await this.createStandardRoles();
    
    console.log(`✓ Created ${roles.length} system roles`);
    roles.forEach(r => {
      console.log(`  - ${r.template}: ${r.permissionCount} permissions`);
    });
    
    return roles;
  }
}