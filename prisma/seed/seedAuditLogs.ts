import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function seedAuditLogs() {
  console.log('📝 Starting Audit Logs Seeding...');

  try {
    const users = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true, name: true, email: true },
    });

    if (users.length === 0) {
      console.log('⚠️  No users found for audit logs seeding');
      return;
    }

    let totalAuditLogs = 0;
    const auditLogCount = faker.number.int({ min: 50, max: 150 });

    console.log(`Creating ${auditLogCount} audit logs...`);

    for (let i = 0; i < auditLogCount; i++) {
      const user = faker.helpers.arrayElement(users);
      const action = faker.helpers.arrayElement(['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'IMPORT', 'APPROVE', 'REJECT', 'ASSIGN', 'UNASSIGN']);
      const entityType = faker.helpers.arrayElement(['USER', 'CUSTOMER', 'ORDER', 'PRODUCT', 'PACKAGE', 'CATEGORY', 'ROLE', 'PERMISSION', 'TEAM', 'GROUP', 'ALLOCATION', 'ATTENDANCE', 'NOTIFICATION', 'COMPLAIN', 'REMINDER', 'COURIER', 'SETTINGS']);

      const createdAt = faker.date.between({
        from: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        to: new Date(),
      });

      const entityId = faker.number.int({ min: 1, max: 1000 }).toString();

      await prisma.auditLog.create({
        data: {
          entityType,
          entityId,
          action: action as any,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          ipAddress: faker.internet.ip(),
          userAgent: faker.internet.userAgent(),
          createdAt,
          changedFields: ['field1', 'field2'],
        },
      });

      totalAuditLogs++;
    }

    console.log(`✅ Created ${totalAuditLogs} audit logs`);
    console.log('\n��� Audit Log Statistics:');
    console.log(`��� Total Logs: ${totalAuditLogs}`);

  } catch (error) {
    console.error('❌ Audit logs seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedAuditLogs();
    console.log('��� Audit logs seeding completed successfully!');
  } catch (error) {
    console.error('❌ Audit logs seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

export default seedAuditLogs;

if (require.main === module) {
  main();
}
