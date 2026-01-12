import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function seedOrderManagement() {
  console.log('📋 Starting Order Management Seeding...');

  try {
    // Get all orders
    const orders = await prisma.order.findMany({
      take: 100,
      include: {
        customer: true,
        agent: true,
      },
    });

    if (orders.length === 0) {
      console.log('❌ No orders found. Please run masterSeed first.');
      return;
    }

    console.log(`Processing ${orders.length} orders...`);

    let statusHistoryCount = 0;
    let orderAssignmentCount = 0;
    let orderNoteCount = 0;
    let deliveryAttemptCount = 0;

    for (const order of orders) {
      // Create order status history
      const statuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
      let currentDate = new Date(order.orderDate);
      
      for (let i = 0; i < statuses.length; i++) {
        const status = statuses[i];
        
        // Add some randomness to progression (20% chance to stop early)
        if (i > 0 && Math.random() < 0.2) break;
        
        currentDate = new Date(currentDate.getTime() + faker.number.int({ min: 1, max: 3 }) * 24 * 60 * 60 * 1000);
        
        const existingHistory = await prisma.orderStatusHistory.findFirst({
          where: {
            orderId: order.id,
            status: status,
          },
        });

        if (!existingHistory) {
          await prisma.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: status,
              changedAt: currentDate,
              notes: faker.helpers.arrayElement([
                `Order ${status.toLowerCase()}`,
                `Status updated by system`,
                `Customer notified`,
                `Processing in warehouse`,
                `Out for delivery`,
              ]),
            },
          });
          statusHistoryCount++;
        }
        
        // Update main order status to the latest
        await prisma.order.update({
          where: { id: order.id },
          data: { status: status },
        });
      }

      // Create order assignment to agent (if not already assigned)
      if (order.agentId) {
        const existingAssignment = await prisma.orderAssignment.findFirst({
          where: {
            orderId: order.id,
            assignedToId: order.agentId,
          },
        });

        if (!existingAssignment) {
          await prisma.orderAssignment.create({
            data: {
              orderId: order.id,
              assignedToId: order.agentId,
              assignedAt: new Date(order.orderDate),
              isActive: true,
              notes: 'Auto-assigned by system',
            },
          });
          orderAssignmentCount++;
        }
      }

      // Create order notes/comments
      const noteCount = faker.number.int({ min: 1, max: 3 });
      for (let n = 0; n < noteCount; n++) {
        const noteDate = new Date(order.orderDate.getTime() + n * 24 * 60 * 60 * 1000);
        
        const existingNote = await prisma.orderNote.findFirst({
          where: {
            orderId: order.id,
            createdAt: noteDate,
          },
        });

        if (!existingNote) {
          await prisma.orderNote.create({
            data: {
              orderId: order.id,
              note: faker.helpers.arrayElement([
                'Customer called to confirm address',
                'Special delivery instructions noted',
                'Payment verified successfully',
                'Customer requested expedited shipping',
                'Quality check completed',
                'Package prepared for dispatch',
              ]),
              createdAt: noteDate,
            },
          });
          orderNoteCount++;
        }
      }

      // Create delivery attempts for shipped/delivered orders
      if (order.status === 'SHIPPED' || order.status === 'DELIVERED') {
        const attemptCount = faker.number.int({ min: 1, max: 2 });
        
        for (let a = 0; a < attemptCount; a++) {
          const attemptDate = new Date(currentDate.getTime() + a * 24 * 60 * 60 * 1000);
          const isSuccessful = a === attemptCount - 1 && order.status === 'DELIVERED';
          
          const existingAttempt = await prisma.deliveryAttempt.findFirst({
            where: {
              orderId: order.id,
              attemptDate: attemptDate,
            },
          });

          if (!existingAttempt) {
            await prisma.deliveryAttempt.create({
              data: {
                orderId: order.id,
                attemptDate: attemptDate,
                isSuccessful: isSuccessful,
                notes: isSuccessful 
                  ? 'Package delivered successfully'
                  : faker.helpers.arrayElement([
                      'Customer not available',
                      'Wrong address',
                      'Will retry tomorrow',
                      'Customer rescheduled',
                    ]),
                deliveryPersonName: faker.person.fullName(),
                deliveryPersonPhone: faker.phone.number(),
              },
            });
            deliveryAttemptCount++;
          }
        }
      }
    }

    const totalOrders = await prisma.order.count();
    
    console.log('\n📊 Order Management Statistics:');
    console.log(`📋 Total Orders: ${totalOrders}`);
    console.log(`📈 Status History Entries: ${statusHistoryCount}`);
    console.log(`👤 Order Assignments: ${orderAssignmentCount}`);
    console.log(`📝 Order Notes: ${orderNoteCount}`);
    console.log(`🚚 Delivery Attempts: ${deliveryAttemptCount}`);

    console.log('\n✅ Order management seeding completed successfully!');

  } catch (error) {
    console.error('❌ Order management seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await seedOrderManagement();
  } catch (error) {
    console.error('💥 Order management seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

export default seedOrderManagement;

if (require.main === module) {
  main();
}
