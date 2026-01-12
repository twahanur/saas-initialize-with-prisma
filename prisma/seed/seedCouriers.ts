import { PrismaClient } from "@prisma/client";
import { faker } from "@faker-js/faker";

const prisma = new PrismaClient();

async function seedCouriers() {
  console.log("🚚 Starting Courier Seeding...");

  try {
    // Get all orders
    const orders = await prisma.order.findMany({
      where: {
        courier: null, // Only orders without courier assignments
      },
      take: 50,
    });

    if (orders.length === 0) {
      console.log("No orders found for courier seeding");
      return;
    }

    const courierServices = [
      'Pathao',
      'Steadfast',
      'RedX',
      'eCourier',
      'Paperfly',
    ];

    let totalCouriers = 0;

    for (const order of orders) {
      const courierService = faker.helpers.arrayElement(courierServices);
      const status = faker.helpers.arrayElement([
        'PENDING',
        'PICKED_UP',
        'IN_TRANSIT',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
      ]) as any;

      const trackingCode = `${courierService.substring(0, 3).toUpperCase()}${faker.number.int({ min: 100000, max: 999999 })}`;

      const courier = await prisma.courier.create({
        data: {
          orderId: order.id,
          courierService: courierService,
          trackingCode: trackingCode,
          invoice: `INV-${faker.number.int({ min: 1000000, max: 9999999 })}`,
          recipientName: faker.person.fullName(),
          recipientPhone: faker.phone.number(),
          recipientAddress: faker.location.streetAddress(),
          status: status,
          note: faker.lorem.sentence(),
          deliveryCharge: new (require('decimal.js'))(faker.number.int({ min: 50, max: 300 })),
          createdAt: faker.date.past({ years: 0.25 }),
        },
      });

      totalCouriers++;
    }

    console.log(`✅ Created ${totalCouriers} courier entries`);

    // Show statistics
    console.log('\n📊 Courier Statistics:');
    console.log(`🚚 Total Courier Entries: ${totalCouriers}`);

  } catch (error) {
    console.error('❌ Courier seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedCouriers();
    console.log('🎉 Courier seeding completed successfully!');
  } catch (error) {
    console.error('💥 Courier seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Export for use in other scripts
export default seedCouriers;

// Run if called directly
if (require.main === module) {
  main();
}
