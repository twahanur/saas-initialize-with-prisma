import { PrismaClient } from "@prisma/client";
import { RBACUtils } from "./rbacUtils";

const prisma = new PrismaClient();
const rbacUtils = new RBACUtils(prisma);

async function main() {
  console.log("Seeding RBAC data...");

  try {
    // Setup system-wide RBAC (SUPER_ADMIN)
    await rbacUtils.setupSystemRBAC();

    // Setup standard organization roles for existing organizations
    const organizations = await prisma.organization.findMany();

    for (const org of organizations) {
      await rbacUtils.setupOrganizationRBAC(org.id);
    }

    console.log("RBAC seeding completed successfully!");
  } catch (error) {
    console.error("Error during RBAC seeding:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error("Error seeding RBAC data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
