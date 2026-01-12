import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function seedNotifications() {
  console.log('🔔 Starting Notifications Seeding...');

  try {
    // Get all users
    const users = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true },
    });

    if (users.length === 0) {
      console.log('⚠️  No users found for notifications seeding');
      return;
    }

    let totalNotifications = 0;

    console.log(`Creating notifications for ${users.length} users...`);

    // Create notifications for each user
    for (const user of users) {
      const notificationCount = faker.number.int({ min: 5, max: 15 });

      for (let i = 0; i < notificationCount; i++) {
        const notificationType = faker.helpers.arrayElement([
          'ORDER_CREATED',
          'ORDER_UPDATED',
          'SYSTEM_UPDATE',
          'ANNOUNCEMENT',
          'ALERT',
        ]) as any;

        const priority = faker.helpers.weightedArrayElement([
          { weight: 60, value: 'NORMAL' },
          { weight: 30, value: 'HIGH' },
          { weight: 10, value: 'URGENT' },
        ]);

        const isRead = Math.random() > 0.3;

        const createdAt = faker.date.between({
          from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          to: new Date(),
        });

        await prisma.notification.create({
          data: {
            userId: user.id,
            type: notificationType,
            priority: priority as any,
            title: faker.lorem.sentence({ min: 2, max: 5 }),
            message: faker.lorem.paragraph(),
            isRead: isRead,
            readAt: isRead ? faker.date.between({ from: createdAt, to: new Date() }) : null,
            createdAt: createdAt,
            expiresAt: priority === 'URGENT' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : null,
          },
        });
        totalNotifications++;
      }
    }

    console.log(`✅ Created ${totalNotifications} notifications`);

    // Show statistics
    const readStats = await prisma.notification.groupBy({
      by: ['isRead'],
      _count: { id: true },
    });

    console.log('\n📊 Notification Statistics:');
    console.log(`🔔 Total Notifications: ${totalNotifications}`);

    for (const stat of readStats) {
      console.log(`  ${stat.isRead ? 'Read' : 'Unread'}: ${stat._count.id} notifications`);
    }

  } catch (error) {
    console.error('❌ Notifications seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedNotifications();
    console.log('🎉 Notifications seeding completed successfully!');
  } catch (error) {
    console.error('💥 Notifications seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Export for use in other scripts
export default seedNotifications;

// Run if called directly
if (require.main === module) {
  main();
}
