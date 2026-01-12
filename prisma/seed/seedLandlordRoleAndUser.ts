
import { PrismaClient } from '../../node_modules/@prisma/client/landlord';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function upsertPermissions(keys: string[]) {
  const created: any[] = [];
  for (const key of keys) {
    const p = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: {
        key,
        name: key.replace(/\./g, " ").toUpperCase(),
        description: `Permission for ${key}`,
      },
    });
    created.push(p);
  }
  return created;
}

async function main() {
  console.log('🌱 Seeding Landlord Roles and Users...');

  // 1. Ensure Permissions Exist
  const permissionKeys = [
    'orders.manage',
    'payments.approve',
    'payments.reject',
    'super_admin', // Ensure super_admin permission exists
    'system:admin'
  ];

  await upsertPermissions(permissionKeys);
  console.log('✅ Permissions synced');

  // 2. Create Order Manager Role
  const roleName = 'Order Manager';
  
  // Need to fetch it properly if upsert syntax with null is tricky
  const orderManagerRole = await prisma.role.findFirst({
      where: { name: roleName, organizationId: null }
  });

  if (!orderManagerRole) {
      // Create if not found (fallback)
      const newRole = await prisma.role.create({
          data: {
            name: roleName,
            description: 'Can manage orders and payments',
            organizationId: null,
            isSystemRole: false,
          }
      });
      console.log(`✅ Created Role: ${newRole.name}`);
      await assignPermissions(newRole.id, ['orders.manage', 'payments.approve', 'payments.reject']);
  } else {
      console.log(`ℹ️ Role already exists: ${orderManagerRole.name}`);
      await assignPermissions(orderManagerRole.id, ['orders.manage', 'payments.approve', 'payments.reject']);
  }

  // 3. Create Landlord User
  const userEmail = 'order.manager@landlord.com';
  const hashedPassword = await bcrypt.hash('Password123!', 10);

  const user = await prisma.user.upsert({
    where: { email: userEmail },
    update: {},
    create: {
      email: userEmail,
      name: 'John Order',
      password: hashedPassword,
      is_active: true,
      email_verified: true,
      organizationId: null
    },
  });

  console.log(`✅ Created/Updated User: ${user.email}`);

  // 4. Assign Role to User
  // Re-fetch role to be sure
  const finalRole = await prisma.role.findFirst({
    where: { name: roleName, organizationId: null }
  });

  if (finalRole) {
      await prisma.userRole.upsert({
        where: {
            userId_roleId: {
                userId: user.id,
                roleId: finalRole.id
            }
        },
        update: {},
        create: {
            userId: user.id,
            roleId: finalRole.id
        }
      });
      console.log(`✅ Assigned '${finalRole.name}' to ${user.email}`);
  }

  console.log('✅ Seeding Complete!');
}

async function assignPermissions(roleId: number, keys: string[]) {
    for (const key of keys) {
        const perm = await prisma.permission.findUnique({ where: { key } });
        if (perm) {
            await prisma.rolePermission.upsert({
                where: {
                    roleId_permissionId: {
                        roleId: roleId,
                        permissionId: perm.id
                    }
                },
                update: {},
                create: {
                    roleId: roleId,
                    permissionId: perm.id
                }
            });
        }
    }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
