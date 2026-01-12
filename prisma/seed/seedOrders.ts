import { PrismaClient } from '../../node_modules/@prisma/client/tenant';
// Use Prisma.Decimal via runtime import
import { Prisma } from '../../node_modules/@prisma/client/tenant';

const prisma = new PrismaClient();

function randomQuantity() {
  // 1..5 with skew toward 1-2
  const r = Math.random();
  if (r < 0.5) return 1;
  if (r < 0.8) return 2;
  return Math.floor(Math.random() * 3) + 3; // 3-5
}

function randomCommissionRate() {
  // Commission rate between 3% and 12%
  const pct = 3 + Math.random() * 9; // 3..12
  return pct.toFixed(2); // store as string for Decimal
}

async function main() {
  const TARGET = Number(process.env.ORDER_TARGET_COUNT || 60);
  const isProd = process.env.NODE_ENV === "production";
  const allowProd = process.env.ALLOW_SEED_ORDERS_IN_PROD === "true";
  if (isProd && !allowProd) {
    console.error(
      "❌ Refusing to seed orders in production. Set ALLOW_SEED_ORDERS_IN_PROD=true to override.",
    );
    return;
  }
  const existing = await prisma.order.count();
  if (existing >= TARGET) {
    console.log(
      `ℹ️  Found ${existing} orders (>= ${TARGET}). Skipping orders seeding.`,
    );
    return;
  }

  // Need products, users (agents), customers
  const products = await prisma.product.findMany({
    select: { id: true, price: true },
  });
  const agents = await prisma.user.findMany({
    where: {
      roles: {
        some: {
          role: { name: "Agent" },
        },
      },
    },
    select: { id: true },
  });
  const customers = await prisma.customer.findMany({
    select: { id: true },
  });

  if (!products.length || !agents.length || !customers.length) {
    console.warn(
      "⚠️  Need products, agent users, and customers before seeding orders.",
    );
    return;
  }

  const toCreate = TARGET - existing;
  console.log(`Creating ${toCreate} orders to reach ${TARGET} total...`);

  const data = Array.from({ length: toCreate }).map((_, i) => {
    const product = products[i % products.length];
    const agent = agents[i % agents.length];
    const customer = customers[i % customers.length];
    const quantity = randomQuantity();
    const commissionRateStr = randomCommissionRate();
    const price = new Prisma.Decimal(product.price.toString());
    const totalAmount = price.mul(quantity);
    const commissionRate = new Prisma.Decimal(commissionRateStr); // e.g. 5.00 represents 5%
    const commission = totalAmount
      .mul(commissionRate)
      .div(new Prisma.Decimal(100));

    // Spread orders across recent 60 days
    const orderDate = new Date();
    orderDate.setDate(orderDate.getDate() - Math.floor(Math.random() * 60));

    return {
      productId: product.id,
      agentId: agent.id,
      customerId: customer.id,
      quantity,
      totalAmount: totalAmount.toString(),
      commissionRate: commissionRate.toString(),
      commission: commission.toString(),
      orderDate,
    };
  });

  await prisma.order.createMany({ data });
  console.log(`✅ Created ${data.length} orders`);
}

main()
  .catch((err) => {
    console.error("❌ Orders seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
