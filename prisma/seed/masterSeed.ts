import { PrismaClient } from "@prisma/client";
const bcrypt = require("bcryptjs");
import { faker } from "@faker-js/faker";
import { RBACUtils } from "./rbacUtils";

const prisma = new PrismaClient();
const rbacUtils = new RBACUtils(prisma);

// Configuration
const TOTAL_CUSTOMERS = 800;
const MIN_ORDERS = 200;
const MAX_ORDERS = 500;
const NUM_LEADERS = 3;
const AGENTS_PER_LEADER = 6;

// Super Admin Configuration
const SUPER_ADMIN = {
  email: "superadmin@optilux.com",
  password: "Password@123",
  name: "Super Administrator",
  userId: "SUPER-ADMIN-001",
};

// Admin Configuration
const ADMIN = {
  email: "admin@optilux.com",
  password: "Password@123",
  name: "System Administrator",
  userId: "ADMIN-001",
};

const STANDARD_PASSWORD = "Password@123";

async function createRBACSystem() {
  console.log("📋 Setting up RBAC system...");

  try {
    await rbacUtils.upsertPermissions();
    await rbacUtils.setupSystemRBAC();
    console.log("✅ RBAC system setup completed\n");
  } catch (error) {
    console.error("❌ RBAC setup failed:", error);
    throw error;
  }
}

async function createSuperAdmin() {
  console.log("🔑 Creating Super Admin...");

  const existingAdmin = await prisma.user.findUnique({
    where: { email: SUPER_ADMIN.email },
  });

  if (existingAdmin) {
    console.log("Super Admin already exists, skipping...");
    return existingAdmin;
  }

  const hashedPassword = await bcrypt.hash(SUPER_ADMIN.password, 10);

  const superAdmin = await prisma.user.create({
    data: {
      email: SUPER_ADMIN.email,
      name: SUPER_ADMIN.name,
      password: hashedPassword,
      userId: SUPER_ADMIN.userId,
      is_active: true,
      email_verified: true,
      is_approved: true,
      isSuperAdmin: true,
    },
  });

  console.log(`✅ Created Super Admin: ${superAdmin.email}`);
  return superAdmin;
}

async function createUsers() {
  console.log("👥 Creating users...");

  const hashedPassword = await bcrypt.hash(STANDARD_PASSWORD, 10);
  const users = [];

  // Create system admin
  let admin = await prisma.user.findUnique({
    where: { email: ADMIN.email },
  });

  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: ADMIN.email,
        name: ADMIN.name,
        password: hashedPassword,
        userId: ADMIN.userId,
        phone: "+8801700000001",
        is_active: true,
        email_verified: true,
        is_approved: true,
      },
    });
    console.log(`✓ Created admin: ${admin.name}`);
  }
  users.push(admin);

  // Assign admin role
  const adminRole = await rbacUtils.getRoleByName("ADMIN");
  if (adminRole) {
    await rbacUtils.assignRoleToUser(admin.id, adminRole.id);
  }

  // Create team leaders
  for (let i = 1; i <= NUM_LEADERS; i++) {
    const leaderEmail = `leader${i}@optilux.com`;
    let teamLeader = await prisma.user.findUnique({
      where: { email: leaderEmail },
    });

    if (!teamLeader) {
      teamLeader = await prisma.user.create({
        data: {
          email: leaderEmail,
          name: `Team Leader ${i}`,
          password: hashedPassword,
          userId: `LEADER-${String(i).padStart(3, "0")}`,
          phone: `+88017000000${i + 1}`,
          is_active: true,
          email_verified: true,
          is_approved: true,
          commissionRate: 5.0,
        },
      });
      console.log(`✓ Created leader: ${teamLeader.name}`);
    }
    users.push(teamLeader);

    // Assign leader role
    const leaderRole = await rbacUtils.getRoleByName("LEADER");
    if (leaderRole) {
      await rbacUtils.assignRoleToUser(teamLeader.id, leaderRole.id);
    }

    // Create agents for this leader
    for (let j = 1; j <= AGENTS_PER_LEADER; j++) {
      const agentNum = (i - 1) * AGENTS_PER_LEADER + j;
      const agentEmail = `agent${agentNum}@optilux.com`;
      
      let agent = await prisma.user.findUnique({
        where: { email: agentEmail },
      });

      if (!agent) {
        agent = await prisma.user.create({
          data: {
            email: agentEmail,
            name: `Sales Agent ${agentNum}`,
            password: hashedPassword,
            userId: `AGENT-${String(agentNum).padStart(3, "0")}`,
            phone: `+88018${String(agentNum).padStart(8, "0")}`,
            is_active: true,
            email_verified: true,
            is_approved: true,
            commissionRate: 3.0,
          },
        });
        console.log(`✓ Created agent: ${agent.name}`);
      }
      users.push(agent);

      // Assign agent role
      const agentRole = await rbacUtils.getRoleByName("AGENT");
      if (agentRole) {
        await rbacUtils.assignRoleToUser(agent.id, agentRole.id);
      }

      // Create team relationship
      const existingTeamMember = await prisma.teamMember.findFirst({
        where: {
          leaderId: teamLeader.id,
          agentId: agent.id,
        },
      });

      if (!existingTeamMember) {
        await prisma.teamMember.create({
          data: {
            leaderId: teamLeader.id,
            agentId: agent.id,
            assignedBy: admin.id,
          },
        });
      }
    }
  }

  console.log(`✅ Created ${users.length} users total\n`);
  return users;
}

async function createCategories() {
  console.log("📦 Creating categories and subcategories...");

  const categories = [
    { name: "Beauty & Personal Care", subcategories: ["Skincare", "Haircare", "Makeup", "Fragrances"] },
    { name: "Health & Wellness", subcategories: ["Vitamins", "Supplements", "Fitness", "Medical Supplies"] },
    { name: "Home & Living", subcategories: ["Kitchen", "Bedroom", "Bathroom", "Decor"] },
    { name: "Electronics", subcategories: ["Mobile", "Laptop", "Accessories", "Audio"] },
    { name: "Fashion", subcategories: ["Men", "Women", "Kids", "Accessories"] },
  ];

  for (const cat of categories) {
    let category = await prisma.category.findFirst({
      where: { name: cat.name },
    });

    if (!category) {
      category = await prisma.category.create({
        data: { name: cat.name },
      });
    }

    for (const subName of cat.subcategories) {
      const existingSub = await prisma.subCategory.findFirst({
        where: {
          name: subName,
          categoryId: category.id,
        },
      });

      if (!existingSub) {
        await prisma.subCategory.create({
          data: {
            name: subName,
            categoryId: category.id,
          },
        });
      }
    }
  }

  console.log("✅ Categories created\n");
}

async function createProducts() {
  console.log("🛍️  Creating products...");

  const subcategories = await prisma.subCategory.findMany();
  
  const productTemplates = [
    { prefix: "Premium", priceRange: [2000, 5000] },
    { prefix: "Standard", priceRange: [1000, 2000] },
    { prefix: "Budget", priceRange: [500, 1000] },
    { prefix: "Luxury", priceRange: [5000, 10000] },
  ];

  let productCount = 0;

  for (const sub of subcategories) {
    for (const template of productTemplates) {
      const productName = `${template.prefix} ${sub.name} Product ${productCount + 1}`;
      
      const existing = await prisma.product.findFirst({
        where: { name: productName },
      });

      if (!existing) {
        const price = faker.number.int({ min: template.priceRange[0], max: template.priceRange[1] });
        
        await prisma.product.create({
          data: {
            name: productName,
            description: faker.commerce.productDescription(),
            price: price,
            discountPrice: price * 0.9,
            stock: faker.number.int({ min: 50, max: 500 }),
            sku: `SKU-${String(productCount + 1).padStart(6, "0")}`,
            subCategoryId: sub.id,
            status: "ACTIVE",
          },
        });
        productCount++;
      }
    }
  }

  console.log(`✅ Created ${productCount} products\n`);
}

async function createCustomers() {
  console.log("👤 Creating customers...");

  let customerCount = 0;

  for (let i = 1; i <= TOTAL_CUSTOMERS; i++) {
    const email = `customer${i}@example.com`;
    
    const existing = await prisma.customer.findFirst({
      where: { email },
    });

    if (!existing) {
      const gender = faker.helpers.arrayElement(["MALE", "FEMALE", "OTHER"]);
      
      await prisma.customer.create({
        data: {
          name: faker.person.fullName({ sex: gender === "MALE" ? "male" : "female" }),
          email,
          phone: `+8801${faker.string.numeric(9)}`,
          customerId: `CUST-${String(i).padStart(6, "0")}`,
          gender,
          profession: faker.person.jobTitle(),
          customerLevel: faker.helpers.arrayElement(["BRONZE", "SILVER", "GOLD", "PLATINUM"]),
        },
      });
      customerCount++;
    }
  }

  console.log(`✅ Created ${customerCount} customers\n`);
}

async function createCustomerAllocations() {
  console.log("📊 Creating customer allocations...");

  const leaders = await prisma.user.findMany({
    where: { is_active: true },
    include: {
      teamsLed: {
        include: { agent: true },
      },
    },
  });

  const customers = await prisma.customer.findMany();

  const leaderWithTeam = leaders.filter(l => l.teamsLed.length > 0);

  if (leaderWithTeam.length === 0) {
    console.log("⚠️  No leaders with teams found");
    return;
  }

  // Create a batch for allocation
  const admin = await prisma.user.findFirst({
    where: { email: ADMIN.email },
  });

  const batch = await prisma.leaderBatch.create({
    data: {
      leaderId: leaderWithTeam[0].id,
      createdBy: admin!.id,
      status: "IN_PROGRESS",
    },
  });

  let allocatedCount = 0;
  const customersPerAgent = Math.floor(customers.length / (NUM_LEADERS * AGENTS_PER_LEADER));

  for (const leader of leaderWithTeam) {
    const agents = leader.teamsLed.map(t => t.agent);
    
    for (const agent of agents) {
      const startIdx = allocatedCount;
      const endIdx = Math.min(startIdx + customersPerAgent, customers.length);
      const agentCustomers = customers.slice(startIdx, endIdx);

      for (const customer of agentCustomers) {
        const existing = await prisma.agentCustomerAssignment.findFirst({
          where: {
            customerId: customer.id,
            agentId: agent.id,
          },
        });

        if (!existing) {
          await prisma.agentCustomerAssignment.create({
            data: {
              customerId: customer.id,
              agentId: agent.id,
              batchId: batch.id,
              status: "ASSIGNED",
            },
          });
          allocatedCount++;
        }
      }
    }
  }

  console.log(`✅ Allocated ${allocatedCount} customers to agents\n`);
}

async function createOrders() {
  console.log("🛒 Creating orders...");

  const assignments = await prisma.agentCustomerAssignment.findMany({
    include: {
      customer: true,
      agent: true,
    },
  });

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
  });

  const orderCount = faker.number.int({ min: MIN_ORDERS, max: MAX_ORDERS });

  for (let i = 0; i < orderCount; i++) {
    const assignment = faker.helpers.arrayElement(assignments);
    const product = faker.helpers.arrayElement(products);
    const quantity = faker.number.int({ min: 1, max: 5 });
    const totalAmount = Number(product.price) * quantity;
    const commissionRate = 3.0; // Default commission rate
    const commission = (totalAmount * commissionRate) / 100;

    await prisma.order.create({
      data: {
        customerId: assignment.customerId,
        agentId: assignment.agentId,
        productId: product.id,
        quantity,
        totalAmount,
        commissionRate,
        commission,
        orderDate: faker.date.recent({ days: 90 }),
      },
    });
  }

  console.log(`✅ Created ${orderCount} orders\n`);
}

async function main() {
  console.log("🚀 Starting seed process...\n");

  try {
    await createRBACSystem();
    await createSuperAdmin();
    await createUsers();
    await createCategories();
    await createProducts();
    await createCustomers();
    await createCustomerAllocations();
    await createOrders();

    console.log("🎉 Seed completed successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main();
}

export default main;
