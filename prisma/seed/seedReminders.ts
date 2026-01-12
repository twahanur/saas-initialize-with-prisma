import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function seedReminders() {
  console.log('⏰ Starting Customer Reminders Seeding...');

  try {
    // Get all customers
    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: { id: true },
    });

    const users = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true },
    });

    if (customers.length === 0 || users.length === 0) {
      console.log('⚠️  No customers or users found for reminders seeding');
      return;
    }

    let totalReminders = 0;

    // Create reminders for random customers
    const customerRemindersCount = Math.min(customers.length, faker.number.int({ min: 20, max: 50 }));
    const selectedCustomers = faker.helpers.arrayElements(customers, customerRemindersCount);

    console.log(`Creating ${selectedCustomers.length} customer reminders...`);

    for (const customer of selectedCustomers) {
      const assignedUser = faker.helpers.arrayElement(users);
      const reminderCount = faker.number.int({ min: 1, max: 4 });

      for (let i = 0; i < reminderCount; i++) {
        const priority = faker.helpers.weightedArrayElement([
          { weight: 50, value: 'LOW' },
          { weight: 35, value: 'MEDIUM' },
          { weight: 15, value: 'HIGH' },
        ]);

        const status = faker.helpers.weightedArrayElement([
          { weight: 30, value: 'PENDING' as const },
          { weight: 50, value: 'COMPLETED' as const },
          { weight: 20, value: 'CANCELLED' as const },
        ]);

        const remindAt = faker.date.future({ years: 0.1 });
        const assignedUser = faker.helpers.arrayElement(users);

        await prisma.customerReminder.create({
          data: {
            customerId: customer.id,
            userId: assignedUser.id,
            title: faker.lorem.sentence({ min: 3, max: 6 }),
            note: faker.lorem.paragraph(),
            remindAt: remindAt,
            status: status,
            isNotified: status === 'COMPLETED',
            notifiedAt: status === 'COMPLETED' ? faker.date.past({ years: 0.1 }) : null,
            createdAt: faker.date.past({ years: 0.2 }),
          },
        });
        totalReminders++;
      }
    }

    console.log(`✅ Created ${totalReminders} reminders`);

    // Show statistics
    const reminderStats = await prisma.customerReminder.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    console.log('\n📊 Customer Reminder Statistics:');
    console.log(`⏰ Total Reminders: ${totalReminders}`);

    for (const stat of reminderStats) {
      console.log(`  ${stat.status}: ${stat._count.id} reminders`);
    }

  } catch (error) {
    console.error('❌ Reminders seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedReminders();
    console.log('🎉 Reminders seeding completed successfully!');
  } catch (error) {
    console.error('💥 Reminders seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Export for use in other scripts
export default seedReminders;

// Run if called directly
if (require.main === module) {
  main();
}
