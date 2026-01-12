import { PrismaClient } from '../../node_modules/@prisma/client/landlord';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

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
  ];

  for (const orgData of organizations) {
    const existing = await prisma.organization.findUnique({
      where: { slug: orgData.slug },
    });

    if (existing) {
      console.log(`Organization ${orgData.name} already exists, skipping...`);
      continue;
    }

    const apiKey = `olx_${Math.random().toString(36).substring(2, 15)}`;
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
        plan: { connect: { slug: orgData.planSlug } }
      },
    });

    const ownerRole = await prisma.role.create({
      data: {
        organizationId: organization.id,
        name: 'Owner',
        description: 'Organization owner with full access',
        isSystemRole: true,
      },
    });

    const hashedPassword = await bcrypt.hash(orgData.ownerPassword, 10);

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

    await prisma.userRole.create({
      data: {
        userId: owner.id,
        roleId: ownerRole.id,
      },
    });

    console.log(`Created organization: ${organization.name}`);
  }
}

async function createDemoCoupons() {
  console.log('Creating demo coupons...');
  const coupons = [
    { code: 'WELCOME20', discountType: 'PERCENTAGE', discountValue: 20 },
    { code: 'FLAT50', discountType: 'FIXED_AMOUNT', discountValue: 50, minPurchase: 100 },
  ] as any[];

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
  console.log('🌱 Seeding Landlord Database...');
  try {
    await createSubscriptionPlans();
    await createDemoOrganizations();
    await createDemoCoupons();
    console.log('✅ Seeding Complete!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
