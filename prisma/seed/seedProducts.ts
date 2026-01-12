import { PrismaClient, ProductStatus, StockStatus } from '../../node_modules/@prisma/client/tenant';

const prisma = new PrismaClient();

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function randomPrice(min = 200, max = 50000) {
  const value = Math.random() * (max - min) + min;
  // 2 decimal places as string for Prisma Decimal
  return value.toFixed(2);
}

function maybeDiscount(priceStr: string) {
  const price = parseFloat(priceStr);
  // 40% chance to have a discount between 5% and 25%
  if (Math.random() < 0.4) {
    const pct = 0.05 + Math.random() * 0.2;
    return (price * (1 - pct)).toFixed(2);
  }
  return null;
}

function randomStock() {
  // skewed distribution toward in-stock
  const r = Math.random();
  if (r < 0.1) return 0;
  if (r < 0.2) return Math.floor(Math.random() * 5);
  return Math.floor(Math.random() * 100) + 5;
}

function computeStockStatus(stock: number): StockStatus {
  if (stock === 0) return StockStatus.OUT_OF_STOCK;
  if (stock < 5) return StockStatus.LOW_STOCK;
  return StockStatus.IN_STOCK;
}

function randomWeight() {
  // 0.1kg to 10kg
  const value = (Math.random() * 9.9 + 0.1).toFixed(2);
  return value; // string acceptable for Decimal
}

function randomFrom<T>(arr: readonly T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

function makeSku(index: number) {
  const now = new Date();
  const y = now.getFullYear();
  const m = pad(now.getMonth() + 1);
  const seq = (1000 + index).toString();
  return `SKU-${y}${m}-${seq}`;
}

const categories = [
  "Electronics",
  "Home & Kitchen",
  "Fashion",
  "Health & Beauty",
  "Sports & Outdoors",
  "Office",
  "Automotive",
  "Toys",
] as const;

// Suggested subcategories for each category to seed
const subcategoryMap: Record<string, string[]> = {
  Electronics: ["Mobile Phones", "Audio", "Computers"],
  "Home & Kitchen": ["Kitchen Appliances", "Furniture"],
  Fashion: ["Men", "Women", "Accessories"],
  "Health & Beauty": ["Personal Care", "Wellness"],
  "Sports & Outdoors": ["Fitness", "Outdoor Gear"],
  Office: ["Stationery", "Office Electronics"],
  Automotive: ["Car Accessories", "Tools"],
  Toys: ["Educational", "Action Figures"],
};

function slugify(input: string) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const brands = [
  "Optilux",
  "NovaTech",
  "UrbanPro",
  "HomeMate",
  "FitLife",
  "Skyline",
  "EcoWare",
  "RoadMaster",
] as const;

const adjectives = [
  "Premium",
  "Compact",
  "Smart",
  "Advanced",
  "Eco",
  "Pro",
  "Ultra",
  "Classic",
] as const;

const nouns = [
  "Headphones",
  "Blender",
  "Backpack",
  "Watch",
  "Shoes",
  "Keyboard",
  "Bottle",
  "Lamp",
] as const;

const tagPool = [
  "bestseller",
  "new",
  "discount",
  "limited",
  "bundle",
  "wireless",
  "eco",
  "portable",
] as const;

function randomTags(): string[] {
  const count = Math.floor(Math.random() * 4); // 0..3 tags
  const shuffled = [...tagPool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  const allowProd = process.env.ALLOW_SEED_PRODUCTS_IN_PROD === "true";
  if (isProd && !allowProd) {
    console.error(
      "❌ Refusing to seed products in production. Set ALLOW_SEED_PRODUCTS_IN_PROD=true to override.",
    );
    return;
  }

  // Get organization ID from environment
  const organizationId = process.env.CURRENT_ORG_ID;
  if (!organizationId) {
    console.error(
      "❌ CURRENT_ORG_ID environment variable is required for SaaS seeding",
    );
    return;
  }

  const COUNT = Number(process.env.PRODUCT_COUNT || 40);
  const RESET = process.env.SEED_PRODUCTS_RESET === "true";

  if (RESET) {
    console.log("♻️  Clearing existing products for organization...");
    await prisma.product.deleteMany({
      where: { organizationId: parseInt(organizationId) },
    });
  } else {
    const existing = await prisma.product.count({
      where: { organizationId: parseInt(organizationId) },
    });
    if (existing > 0) {
      console.log(
        `ℹ️  Found ${existing} existing products for organization. Skipping product seeding. Use SEED_PRODUCTS_RESET=true to reseed.`,
      );
      return;
    }
  }

  // Ensure categories and subcategories exist for this organization
  let allSubcategories: { id: number; name: string; categoryName: string }[] =
    [];
  const existingCatCount = await prisma.category.count({
    where: { organizationId: parseInt(organizationId) },
  });
  if (existingCatCount < categories.length) {
    console.log("🗂️  Syncing categories and subcategories for organization...");
    for (const c of categories) {
      const createdCat = await prisma.category.upsert({
        where: { name: c },
        update: {},
        create: {
          organizationId: parseInt(organizationId),
          name: c,
          slug: slugify(c),
          description: `${c} products`,
        },
      });

      const subs = subcategoryMap[c] || [`${c} Default`];
      for (const s of subs) {
        const createdSub = await prisma.subCategory.upsert({
          where: { slug: slugify(s) },
          update: {},
          create: {
            organizationId: parseInt(organizationId),
            name: s,
            slug: slugify(s),
            description: `${s} under ${c}`,
            categoryId: createdCat.id,
          },
        });
        allSubcategories.push({
          id: createdSub.id,
          name: createdSub.name,
          categoryName: c,
        });
      }
    }
  } else {
    // load existing subcategories for this organization
    const found = await prisma.subCategory.findMany({
      where: { organizationId: parseInt(organizationId) },
      include: { category: true },
    });
    allSubcategories = found.map((f: any) => ({
      id: f.id,
      name: f.name,
      categoryName: f.category.name,
    }));
  }

  const data = Array.from({ length: COUNT }).map((_, i) => {
    const name = `${randomFrom(adjectives)} ${randomFrom(nouns)}`;
    const price = randomPrice();
    const discountPrice = maybeDiscount(price);
    const stock = randomStock();
    const chosenSub = randomFrom(allSubcategories);
    return {
      organizationId: parseInt(organizationId),
      name,
      description: `${name} by ${randomFrom(brands)} for ${randomFrom(categories)} category.`,
      price, // Decimal as string
      discountPrice: discountPrice ?? undefined,
      sku: makeSku(i + 1),
      stock,
      subCategoryId: chosenSub?.id,
      brand: randomFrom(brands),
      image_url: undefined,
      image_public_id: undefined,
      is_active: Math.random() > 0.05,
      is_featured: Math.random() < 0.15,
      status: ProductStatus.ACTIVE,
      stock_status: computeStockStatus(stock),
      weight: Math.random() < 0.5 ? randomWeight() : undefined,
      dimensions: undefined,
      tags: randomTags(),
    };
  });

  let createdProducts = 0;
  for (const p of data) {
    const existing = await prisma.product.findUnique({
      where: { sku: p.sku },
    });
    if (!existing) {
      await prisma.product.create({ data: p });
      createdProducts++;
    }
  }
  console.log(`✅ ${createdProducts} new products added successfully!`);
}

main()
  .catch((err) => {
    console.error("❌ Product seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });