import { PrismaClient, Prisma } from '../../node_modules/@prisma/client/tenant';
import { faker } from '@faker-js/faker';
// Configuration
const ALLOW_PROD = process.env.ALLOW_SEED_PACKAGES_IN_PROD === 'true';
const SEED_RESET = process.env.SEED_RESET === 'true';
const PACKAGE_COUNT = 20; // Number of packages to create

const prisma = new PrismaClient();

// Access helper for 'package' model which is a reserved word
const packageModel = (prisma as any).package;

// Package templates
const packageTemplates = [
  {
    namePrefix: 'Starter',
    description: 'Perfect starter package for new customers',
    discount: 10,
    minProducts: 2,
    maxProducts: 3,
  },
  {
    namePrefix: 'Pro',
    description: 'Professional package with premium products',
    discount: 15,
    minProducts: 3,
    maxProducts: 4,
  },
  {
    namePrefix: 'Ultimate',
    description: 'Ultimate package with everything you need',
    discount: 20,
    minProducts: 4,
    maxProducts: 6,
  },
  {
    namePrefix: 'Bundle',
    description: 'Special bundle deal',
    discount: 12,
    minProducts: 2,
    maxProducts: 4,
  },
  {
    namePrefix: 'Combo',
    description: 'Great combo offer',
    discount: 8,
    minProducts: 2,
    maxProducts: 3,
  },
];

const packageCategories = [
  'Electronics',
  'Home & Garden',
  'Sports',
  'Fashion',
  'Office',
  'Kitchen',
  'Gaming',
  'Fitness',
];

function makeSKU(index: number): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const num = String(index).padStart(4, '0');
  return `PKG-${year}${month}-${num}`;
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeSKU(index: number): string {
  return `PKG-${Date.now()}-${index}`;
}

const packageTemplates = [
  {
    namePrefix: 'Starter',
    description: 'Perfect for getting started',
    minProducts: 2,
    maxProducts: 4,
    discount: 10,
  },
  {
    namePrefix: 'Professional',
    description: 'For professional needs',
    minProducts: 4,
    maxProducts: 6,
    discount: 15,
  },
  {
    namePrefix: 'Premium',
    description: 'Premium quality selection',
    minProducts: 6,
    maxProducts: 8,
    discount: 20,
  },
];

const packageCategories = ['Electronics', 'Fashion', 'Home', 'Beauty', 'Sports'];

async function seedPackages() {
  console.log("🎁 Starting package seeding...");

  if (process.env.NODE_ENV === "production" && !ALLOW_PROD) {
    console.error("❌ Refusing to seed packages in production environment.");
    return;
  }

  const organizationId = process.env.CURRENT_ORG_ID;
  if (!organizationId) {
    console.error(
      "❌ CURRENT_ORG_ID environment variable is required for SaaS seeding",
    );
    return;
  }
  const orgIdInt = parseInt(organizationId);

  try {
    const existingCount = await packageModel.count({
      where: { organizationId: orgIdInt },
    });
    console.log(`📦 Found ${existingCount} existing packages`);

    if (existingCount > 0 && !SEED_RESET) {
      console.log("⏭️  Skipping package seeding (packages already exist)");
      return;
    }

    if (SEED_RESET && existingCount > 0) {
      console.log("🗑️  Deleting existing packages...");
      await prisma.packageItem.deleteMany({
        where: {
          package: { organizationId: orgIdInt },
        },
      });
      await packageModel.deleteMany({
        where: { organizationId: orgIdInt },
      });
      console.log("✅ Existing packages deleted");
    }

    const products = await prisma.product.findMany({
      where: {
        organizationId: orgIdInt,
        is_active: true,
        status: "ACTIVE",
        stock: { gt: 10 }, 
      },
      select: {
        id: true,
        name: true,
        price: true,
      },
      take: 50,
    });

    if (products.length < 4) {
      console.error(
        "❌ Not enough products available. Need at least 4 active products.",
      );
      return; 
      // Don't exit process strictly, just return to allow other seeds
    }

    console.log(`📦 Using ${products.length} products for package creation`);
    console.log(`🎯 Creating ${PACKAGE_COUNT} packages...`);

    let totalPackages = 0;
    let totalPackageItems = 0;

    for (let i = 1; i <= PACKAGE_COUNT; i++) {
      const template = getRandomElement(packageTemplates);
      const category = getRandomElement(packageCategories);
      const numProducts = getRandomInt(
        template.minProducts,
        template.maxProducts,
      );

      const shuffled = [...products].sort(() => Math.random() - 0.5);
      const selectedProducts = shuffled.slice(0, numProducts);

      let totalPrice = new Prisma.Decimal(0);
      const items = selectedProducts.map((product) => {
        const quantity = getRandomInt(1, 2);
        const itemTotal = new Prisma.Decimal(product.price).times(quantity);
        totalPrice = totalPrice.plus(itemTotal);

        return {
          productId: product.id,
          quantity,
        };
      });

      const discountPercent = template.discount;
      const discountAmount = (totalPrice * discountPercent) / 100;
      const discountPrice = totalPrice - discountAmount;
      const savingsAmount = totalPrice - discountPrice;

      const packageName = `${template.namePrefix} ${category} Package ${i}`;
      const sku = makeSKU(i);

      // Check if package with SKU exists
      const existingPackage = await packageModel.findFirst({
        where: { sku, organizationId: orgIdInt }
      });

      if (existingPackage) {
        continue;
      }

      const is_featured = Math.random() < 0.3;

      const tags = [
        category,
        template.namePrefix.toLowerCase(),
        `${discountPercent}%-off`,
        `${numProducts}-items`,
      ];

      const packageData = await packageModel.create({
        data: {
          organizationId: orgIdInt,
          name: packageName,
          description: `${template.description}. Includes ${numProducts} quality products.`,
          sku,
          packagePrice: totalPrice,
          discountPrice,
          savingsAmount,
          savingsPercent: discountPercent,
          is_active: true,
          is_featured,
          tags,
        },
      });

      totalPackages++;

      if (i % 5 === 0 || i === PACKAGE_COUNT) {
        console.log(`   ✓ Created ${i}/${PACKAGE_COUNT} packages`);
      }
    }

    // Show statistics
    console.log('\n📊 Package Statistics:');
    console.log(`📦 Total Packages: ${totalPackages}`);
    console.log(`🎁 Total Package Items: ${totalPackageItems}`);

    const allPackages = await prisma.package.findMany();
    const featuredCount = allPackages.filter(p => p.is_featured).length;
    const avgPrice = allPackages.length > 0 
      ? allPackages.reduce((sum, p) => sum + Number(p.packagePrice), 0) / allPackages.length 
      : 0;

    console.log(`⭐ Featured Packages: ${featuredCount}`);
    console.log(`💰 Average Price: ৳${avgPrice.toFixed(2)}`);

    console.log('\n✅ Package seeding completed successfully!');

  } catch (error) {
    console.error('❌ Package seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedPackages();
  } catch (error) {
    console.error('💥 Package seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if executed directly
if (require.main === module) {
  seedPackages()
    .then(() => {
      console.log('🎉 Package seeding process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Package seeding failed:', error);
      process.exit(1);
    });
}

export default seedPackages;
