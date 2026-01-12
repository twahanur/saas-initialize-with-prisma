
import { faker } from "@faker-js/faker";
import { AttendanceStatus, PrismaClient, Shift } from '../../node_modules/@prisma/client/tenant';

const prisma = new PrismaClient();

async function seedAttendances() {
  console.log("🕐 Starting Attendances Seeding...");

  try {
    // Get all active users
    const users = await prisma.user.findMany({
      where: { is_active: true },
      select: { id: true },
    });

    if (users.length === 0) {
      console.log("⚠️  No users found for attendance seeding");
      return;
    }

    console.log(`Creating attendance records for ${users.length} users...`);

    const today = new Date();
    let totalAttendance = 0;

    // Create present attendance records for the past 30 days
    for (const user of users) {
      const daysToCreate = faker.number.int({ min: 15, max: 28 }); // Random attendance days

      for (let day = 0; day < daysToCreate; day++) {
        const date = new Date(today);
        date.setDate(today.getDate() - day);
        date.setHours(0, 0, 0, 0);

        // Skip weekends (Saturday = 6, Sunday = 0)
        if (date.getDay() === 0 || date.getDay() === 6) continue;

        // Check if already exists
        const existing = await prisma.attendance.findFirst({
          where: {
            userId: user.id,
            date: date,
          },
        });

        if (existing) continue;

        // Random clock in time (8:30 AM - 10:00 AM)
        const clockIn = new Date(date);
        const clockInHour = 8 + Math.random() * 1.5;
        clockIn.setHours(
          Math.floor(clockInHour),
          Math.floor((clockInHour % 1) * 60),
          0,
          0,
        );

        // Clock out time (5:00 PM - 7:00 PM) - 80% chance
        let clockOut = null;
        let workingHours = 0;
        if (Math.random() < 0.8) {
          clockOut = new Date(clockIn);
          const clockOutHour = 17 + Math.random() * 2;
          clockOut.setHours(
            Math.floor(clockOutHour),
            Math.floor((clockOutHour % 1) * 60),
            0,
            0,
          );
          workingHours = (clockOut.getTime() - clockIn.getTime()) / (1000 * 60 * 60);
        }

        // Determine if late (after 9:30 AM)
        const isLate = clockIn.getHours() > 9 || (clockIn.getHours() === 9 && clockIn.getMinutes() > 30);
        const lateMinutes = isLate 
          ? Math.floor((clockIn.getTime() - new Date(date).setHours(9, 30, 0, 0)) / (1000 * 60))
          : 0;

        await prisma.attendance.create({
          data: {
            userId: user.id,
            date,
            checkInTime: clockIn,
            checkOutTime: clockOut,
            status: isLate ? "LATE" : "PRESENT",
            isAttend: true,
            lateMinutes,
          },
        });

        totalAttendance++;
      }
    }

    // Create some absent records (10% of users)
    console.log("Creating absent records...");
    const absentCount = Math.floor(users.length * 0.1);

    for (let i = 0; i < absentCount; i++) {
      const randomUser = faker.helpers.arrayElement(users);
      const randomDate = faker.date.recent({ days: 30 });
      randomDate.setHours(0, 0, 0, 0);

      // Skip weekends
      if (randomDate.getDay() === 0 || randomDate.getDay() === 6) continue;

      const existing = await prisma.attendance.findFirst({
        where: {
          userId: randomUser.id,
          date: randomDate,
        },
      });

      if (!existing) {
        await prisma.attendance.create({
          data: {
            userId: randomUser.id,
            date: randomDate,
            isAttend: false,
            status: "ABSENT",
            notes: faker.helpers.arrayElement([
              "Sick leave",
              "Personal emergency",
              "Family event",
              "Medical appointment",
            ]),
          },
        });
        totalAttendance++;
      }
    }

    console.log(`✅ Created ${totalAttendance} attendance records`);

    // Show statistics
    const statusStats = await prisma.attendance.groupBy({
      by: ["status"],
      _count: { id: true },
    });

    console.log("\n📊 Attendance Statistics:");
    console.log(`📋 Total Records: ${totalAttendance}`);
    for (const stat of statusStats) {
      console.log(`  ${stat.status}: ${stat._count.id} records`);
    }

  } catch (error) {
    console.error("❌ Attendance seeding failed:", error);
    throw error;
  }
}

async function main() {
  try {
    await seedAttendances();
    console.log("🎉 Attendance seeding completed successfully!");
  } catch (error) {
    console.error("💥 Attendance seeding failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

export default seedAttendances;

if (require.main === module) {
  main();
}
