import { PrismaClient } from '../../node_modules/@prisma/client/landlord';
import { exec } from 'child_process';
import { promisify } from 'util';
import bcrypt from 'bcryptjs';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

async function runSeed(command: string, name: string) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Running ${name}...`);
  console.log('='.repeat(60));

  try {
    const { stdout, stderr } = await execAsync(command);
    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);
    console.log(`✅ ${name} completed successfully`);
    return true;
  } catch (error: any) {
    console.error(`❌ ${name} failed:`, error.message);
    return false;
  }
}

async function createSubscriptionPlans() {
  console.log('Creating subscription plans...');
  
  const plans = [
    {
      name: 'Starter',
      slug: 'starter',
      priceMonthly: 0,
      priceYearly: 0,
      maxUsers: 5,
      maxCustomers: 50,
      maxProducts: 20
    },
    {
      name: 'Professional',
      slug: 'professional',
      priceMonthly: 29.99,
      priceYearly: 299.99,
      maxUsers: 20,
      maxCustomers: 5000,
      maxProducts: 1000
    },
    {
      name: 'Enterprise',
      slug: 'enterprise',
      priceMonthly: 99.99,
      priceYearly: 999.99,
      maxUsers: 100,
      maxCustomers: 100000,
      maxProducts: 10000
    }
  ];

  for (const plan of plans) {
    const createdPlan = await prisma.subscriptionPlan.upsert({
      where: { slug: plan.slug },
      update: {
        priceMonthly: plan.priceMonthly,
        priceYearly: plan.priceYearly,
        maxUsers: plan.maxUsers,
        maxCustomers: plan.maxCustomers,
      },
      create: {
        name: plan.name,
        slug: plan.slug,
        priceMonthly: plan.priceMonthly,
        priceYearly: plan.priceYearly,
        maxUsers: plan.maxUsers,
        maxCustomers: plan.maxCustomers,
        maxStorage: 1024
      }
    });

    // Add features based on plan
    const features = [];
    if (plan.slug === 'starter') {
        features.push({ key: 'api_access', value: 'basic', name: 'Basic API Access' });
    } else if (plan.slug === 'professional') {
        features.push({ key: 'api_access', value: 'full', name: 'Full API Access' });
        features.push({ key: 'advanced_reports', value: 'true', name: 'Advanced Reports' });
    } else if (plan.slug === 'enterprise') {
        features.push({ key: 'api_access', value: 'full', name: 'Full API Access' });
        features.push({ key: 'advanced_reports', value: 'true', name: 'Advanced Reports' });
        features.push({ key: 'custom_domain', value: 'true', name: 'Custom Domain' });
    }

    for (const f of features) {
        await prisma.planFeature.upsert({
            where: { planId_key: { planId: createdPlan.id, key: f.key } },
            update: { value: f.value, name: f.name },
            create: { ...f, planId: createdPlan.id }
        });
    }
  }
  console.log('✅ Subscription plans created');
}

async function createDemoOrganizations() {
  console.log('Creating demo organizations...');

  const organizations = [
    {
      name: 'Optilux Bangladesh',
      slug: 'optilux-bd',
      email: 'admin@optilux-bd.com',
      phone: '+8801700000000',
      planSlug: 'enterprise',
      ownerName: 'System Admin',
      ownerEmail: 'admin@optilux-bd.com',
      ownerPassword: 'Admin123!',
    },
    {
      name: 'Demo Electronics Ltd',
      slug: 'demo-electronics',
      email: 'admin@demo-electronics.com',
      phone: '+8801700000001',
      planSlug: 'professional',
      ownerName: 'Demo Admin',
      ownerEmail: 'admin@demo-electronics.com',
      ownerPassword: 'Admin123!',
    },
    {
      name: 'Test Company',
      slug: 'test-company',
      email: 'admin@test-company.com',
      phone: '+8801700000002',
      planSlug: 'starter',
      ownerName: 'Test Admin',
      ownerEmail: 'admin@test-company.com',
      ownerPassword: 'Admin123!',
    },
  ];

  const createdOrgs = [];

  for (const orgData of organizations) {
    // Check if organization exists
    const existing = await prisma.organization.findUnique({
      where: { slug: orgData.slug },
    });

    if (existing) {
      console.log(`Organization ${orgData.name} already exists, skipping...`);
      createdOrgs.push(existing);
      continue;
    }

    // Generate API key
    const apiKey = `olx_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
    const apiKeyHash = await bcrypt.hash(apiKey, 10);

    const organization = await prisma.organization.create({
      data: {
        name: orgData.name,
        slug: orgData.slug,
        email: orgData.email,
        phone: orgData.phone,
        apiKey,
        apiKeyHash,
        maxUsers: 10,
        maxCustomers: 1000,
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 
        plan: {
             connect: { slug: orgData.planSlug }
        }
      },
    });

    // Create roles
    const ownerRole = await prisma.role.create({
      data: {
        organizationId: organization.id,
        name: 'Owner',
        description: 'Organization owner with full access',
        isSystemRole: true,
      },
    });

    const adminRole = await prisma.role.create({
      data: {
        organizationId: organization.id,
        name: 'Admin',
        description: 'Organization administrator',
        isSystemRole: true,
      },
    });

    await prisma.role.create({
      data: {
        organizationId: organization.id,
        name: 'Team Leader',
        isSystemRole: true,
      },
    });

    await prisma.role.create({
      data: {
        organizationId: organization.id,
        name: 'Agent',
        isSystemRole: true,
      },
    });

    // Hash owner password
    const hashedPassword = await bcrypt.hash(orgData.ownerPassword, 10);

    // Create owner user
    const owner = await prisma.user.create({
      data: {
        organizationId: organization.id,
        email: orgData.ownerEmail,
        name: orgData.ownerName,
        password: hashedPassword,
        is_active: true,
        email_verified: true,
        status: 'ACTIVE'
      },
    });

    // Assign owner role
    await prisma.userRole.create({
      data: {
        userId: owner.id,
        roleId: ownerRole.id,
      },
    });

    console.log(`Created organization: ${organization.name} with owner: ${owner.email}`);
    createdOrgs.push(organization);
  }

  return createdOrgs;
}

async function createDemoCoupons() {
  console.log('Creating demo coupons...');
  
  const coupons = [
    {
      code: 'WELCOME20',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      description: '20% off for new customers',
    },
    {
      code: 'FLAT50',
      discountType: 'FIXED_AMOUNT',
      discountValue: 50,
      description: '$50 off flat',
      minPurchase: 100
    },
  ];

  for (const coupon of coupons) {
    await (prisma as any).coupon.upsert({
      where: { code: coupon.code },
      update: {},
      create: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minPurchase: coupon.minPurchase || 0,
        isActive: true,
      }
    });
  }
  console.log('✅ Demo coupons created');
}

async function main() {
  console.log('\n🌱 Starting SaaS Database Seeding Process...\n');

  try {
    const baseDbUrl = process.env.DATABASE_URL;
    if (!baseDbUrl) {
      throw new Error('DATABASE_URL is not defined');
    }

    // Step 0: Create Subscription Plans
    await createSubscriptionPlans();

    // Step 1: Create demo organizations
    console.log("Step 1: Creating demo organizations...");
    const organizations = await createDemoOrganizations();

    // Step 2: Create demo coupons
    console.log("Step 2: Creating demo coupons...");
    await createDemoCoupons();

    // Re-fetch all organizations to ensure we seed everyone
    const allOrgs = await prisma.organization.findMany();

    // Step 2 & 3: Provision DB and Seed Data
    for (const org of allOrgs) {
      console.log(`\nProvisioning and Seeding for organization: ${org.name} (${org.slug})`);

      // Construct Tenant DB URL
      // We explicitly replace database name at the end
      // Warning: Simplistic regex. Assumes format /db_name strictly.
      // If DATABASE_URL ends with params? e.g. /crm_landlord?schema=public
      // We should separate connection string from params?
      // Prisma usually puts params after ?
      // Safe replacement: replace /[^/?]+ (\?|$) with /new_db$1
      
      const dbUrlParts = baseDbUrl.split('?');
      const connectionPart = dbUrlParts[0];
      const paramsPart = dbUrlParts[1] ? `?${dbUrlParts[1]}` : '';
      
      const tenantDbName = `crm_tenant_${org.slug}`;
      const lastSlashIndex = connectionPart.lastIndexOf('/');
      const tenantConnectionPart = connectionPart.substring(0, lastSlashIndex + 1) + tenantDbName;
      
      const tenantDbUrl = tenantConnectionPart + paramsPart;

      // Create Database if not exists
      console.log(`Creating database ${tenantDbName} if needed...`);
      await prisma.$executeRawUnsafe(`CREATE DATABASE IF NOT EXISTS \`${tenantDbName}\``);
      
      // Push Tenant Schema
      console.log(`Pushing tenant schema to ${tenantDbName}...`);
      const pushSuccess = await runSeed(
        `DATABASE_URL=${tenantDbUrl} npx prisma db push --schema=./prisma/tenant/schema --skip-generate`, 
        `Schema Push for ${org.name}`,
      );
      
      if (!pushSuccess) {
          console.error(`Skipping seeding for ${org.name} due to schema push failure.`);
          continue;
      }

      const envVars = `CURRENT_ORG_ID=${org.id} CURRENT_ORG_SLUG=${org.slug} DATABASE_URL=${tenantDbUrl}`;

      // Settings
      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedSettings.ts`,
        `Settings for ${org.name}`,
      );

      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedProducts.ts`,
        `Products for ${org.name}`,
      );

      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedCustomers.ts`,
        `Customers for ${org.name}`,
      );

      
      // Users (Landlord DB)
      const landlordEnvVars = `CURRENT_ORG_ID=${org.id} CURRENT_ORG_SLUG=${org.slug} DATABASE_URL=${baseDbUrl}`;
      
      await runSeed(
        `${landlordEnvVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedUsersBulk.ts`,
        `Users for ${org.name}`,
      );


      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedAddresses.ts`,
        `Addresses for ${org.name}`,
      );

      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedOrders.ts`,
        `Orders for ${org.name}`,
      );

      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedPackages.ts`,
        `Packages for ${org.name}`,
      );

      await runSeed(
        `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json prisma/seed/seedAttendances.ts`,
        `Attendances for ${org.name}`,
      );
    }

    // Summary
    console.log("\n" + "=".repeat(60));
    console.log("🎉 SaaS Database Seeding Complete!");
    console.log("=".repeat(60));

    // Check database state (Landlord)
    const orgCount = await prisma.organization.count();
    const roleCount = await prisma.role.count();
    const userCount = await prisma.user.count();

    console.log("\nDatabase Summary (Landlord):");
    console.log(`  🏢 Organizations: ${orgCount}`);
    console.log(`  📊 Roles: ${roleCount}`);
    console.log(`  👥 Users: ${userCount}`);

    console.log("\n🚀 You can now:");
    console.log("  1. Start the server: pnpm run dev");
    console.log("  2. Login with any admin@<slug>.com credentials");

  } catch (error) {
    console.error('\n❌ Seeding process failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error('Fatal error during seeding:', error);
    process.exit(1);
  });