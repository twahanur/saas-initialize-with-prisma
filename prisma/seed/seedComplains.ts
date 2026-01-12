import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function seedComplains() {
  console.log('📋 Starting Complains Seeding...');

  try {
    // Get all customers
    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: { id: true },
    });

    if (customers.length === 0) {
      console.log('⚠️  No customers found for complains seeding');
      return;
    }

    // Get all users (agents)
    const users = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true },
    });

    let totalComplains = 0;

    // Create 3-8% complain rate
    const complainCount = Math.max(1, Math.floor(customers.length * faker.number.float({ min: 0.03, max: 0.08 })));
    
    console.log(`Creating ${complainCount} complains...`);
    
    for (let i = 0; i < complainCount; i++) {
      const customer = faker.helpers.arrayElement(customers);
      const assignedUser = users.length > 0 ? faker.helpers.arrayElement(users) : null;

      const status = faker.helpers.weightedArrayElement([
        { weight: 20, value: 'PENDING' as const },
        { weight: 70, value: 'RESOLVED' as const },
        { weight: 10, value: 'CANCELLED' as const },
      ]);

      const createdAt = faker.date.between({
        from: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        to: new Date(),
      });

      const complain = await prisma.complain.create({
        data: {
          customer_id: customer.id,
          agent_id: assignedUser?.id,
          subject: faker.lorem.sentence({ min: 3, max: 8 }),
          description: faker.lorem.paragraph(),
          status: status,
          created_at: createdAt,
          updated_at: status === 'RESOLVED' ? faker.date.between({ from: createdAt, to: new Date() }) : createdAt,
        },
      });

      totalComplains++;

      if (i % 5 === 0 && i > 0) {
        console.log(`Created ${i} complains...`);
      }
    }

    console.log(`✅ Created ${totalComplains} complains`);

    // Show statistics
    const complainStats = await prisma.complain.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    console.log('\n📊 Complain Statistics:');
    console.log(`📋 Total Complains: ${totalComplains}`);

    for (const stat of complainStats) {
      console.log(`  ${stat.status}: ${stat._count.id} complains`);
    }

  } catch (error) {
    console.error('❌ Complains seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedComplains();
    console.log('🎉 Complains seeding completed successfully!');
  } catch (error) {
    console.error('💥 Complains seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Export for use in other scripts
export default seedComplains;

// Run if called directly
if (require.main === module) {
  main();
}
