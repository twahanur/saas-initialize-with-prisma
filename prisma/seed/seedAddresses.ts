import { PrismaClient } from '../../node_modules/@prisma/client/tenant';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function seedAddresses() {
  console.log('🏠 Starting Customer Addresses Seeding...');

  try {
    // Get all customers
    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: { id: true, name: true, area: true, address: true },
    });

    if (customers.length === 0) {
      console.log('⚠️  No customers found for address seeding');
      return;
    }

    console.log(`Creating addresses for ${customers.length} customers...`);

    const addressTypes = ['HOME', 'OFFICE', 'OTHER'];
    let totalAddresses = 0;

    for (const customer of customers) {
      // Create 1-3 addresses per customer
      const addressCount = faker.number.int({ min: 1, max: 3 });

      for (let i = 0; i < addressCount; i++) {
        const addressType = faker.helpers.arrayElement(addressTypes);
        const isDefault = i === 0; // First address is default

        // Check if address already exists
        const existing = await prisma.customerAddress.findFirst({
          where: {
            customerId: customer.id,
            addressType,
          },
        });

        if (!existing) {
          await prisma.customerAddress.create({
            data: {
              customerId: customer.id,
              addressType,
              addressLine1: customer.address || faker.location.streetAddress(),
              addressLine2: Math.random() > 0.5 ? faker.location.secondaryAddress() : null,
              city: customer.area || faker.location.city(),
              state: faker.location.state(),
              postalCode: faker.location.zipCode(),
              country: 'Bangladesh',
              isDefault,
              contactPerson: customer.name || faker.person.fullName(),
              contactPhone: faker.phone.number(),
            },
          });
          totalAddresses++;
        }
      }
    }

    console.log(`✅ Created ${totalAddresses} customer addresses`);

    // Show statistics
    const typeStats = await prisma.customerAddress.groupBy({
      by: ["addressType"],
      _count: { id: true },
    });

    console.log("\n📊 Address Statistics:");
    console.log(`🏠 Total Addresses: ${totalAddresses}`);
    for (const stat of typeStats) {
      console.log(`  ${stat.addressType}: ${stat._count.id} addresses`);
    }

  } catch (error) {
    console.error('❌ Address seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedAddresses();
    console.log('🎉 Address seeding completed successfully!');
  } catch (error) {
    console.error('💥 Address seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

export default seedAddresses;

if (require.main === module) {
  main();
}
