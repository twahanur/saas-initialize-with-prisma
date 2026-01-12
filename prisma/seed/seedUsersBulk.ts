import { PrismaClient as LandlordClient, UserStatus } from '../../node_modules/@prisma/client/landlord';
// Use require to force correct module loading for Tenant client to avoid potential TS path resolution conflicts affecting the runtime
const { PrismaClient: TenantClient } = require('../../node_modules/@prisma/client/tenant');
import bcrypt from "bcryptjs";

// Initialize Landlord Client moved to main to allow dynamic URL configuration
// const landlordPrisma = new LandlordClient();

// Helper to construct Tenant DB URL
function getTenantDbUrl(baseDbUrl: string, slug: string): string {
    const dbUrlParts = baseDbUrl.split('?');
    const connectionPart = dbUrlParts[0];
    const paramsPart = dbUrlParts[1] ? `?${dbUrlParts[1]}` : '';
    
    const tenantDbName = `crm_tenant_${slug}`;
    const lastSlashIndex = connectionPart.lastIndexOf('/');
    // Use lastIndexOf to safely strip only the DB name
    const tenantConnectionPart = connectionPart.substring(0, lastSlashIndex + 1) + tenantDbName;
    
    return tenantConnectionPart + paramsPart;
}

function makeEmail(i: number, orgId: number) {
  return `user${i}_org${orgId}@example.com`;
}

function makeBDPhone(i: number) {
  const base = 1800000000;
  const num = base + i;
  return `0${num}`;
}

async function main() {
  const TARGET = Number(process.env.USER_TARGET_COUNT || 30);
  const isProd = process.env.NODE_ENV === "production";
  const allowProd = process.env.ALLOW_SEED_USERS_IN_PROD === "true";
  
  if (isProd && !allowProd) {
    console.error("❌ Refusing to seed users in production.");
    return;
  }

  const organizationId = process.env.CURRENT_ORG_ID;
  const currentOrgSlug = process.env.CURRENT_ORG_SLUG;
  // Use LANDLORD_DATABASE_URL if available (tenant seed mode), else DATABASE_URL (master seed mode)
  const landlordUrl = process.env.LANDLORD_DATABASE_URL || process.env.DATABASE_URL;

  if (!organizationId || !currentOrgSlug || !landlordUrl) {
    console.error("❌ CURRENT_ORG_ID, CURRENT_ORG_SLUG, and DATABASE_URL/LANDLORD_DATABASE_URL required");
    return;
  }
  
  const orgIdInt = parseInt(organizationId);

  // Initialize Clients with explicit URLs
  const landlordPrisma = new LandlordClient({
      datasources: { db: { url: landlordUrl } }
  });
  
  // Initialize Tenant Client with explicit connection string
  const tenantDbUrl = getTenantDbUrl(landlordUrl, currentOrgSlug);
  const tenantPrisma = new TenantClient({
      datasources: {
          db: {
              url: tenantDbUrl
          }
      }
  });

/*
  // Debug: Check what Tenant Client thinks User model looks like
  try {
      // @ts-ignore
      const dmmf = require('../../node_modules/@prisma/client/tenant').Prisma.dmmf;
      // ... debug code removed
  } catch (e) {
      // ...
  }
*/

  try {
      console.log(`Ensuring ${TARGET} users exist and are synced for Org ${orgIdInt}...`);

      // 1. Leaders (4 users)
      const leaderEmails = [1, 2, 3, 4].map((n) => `teamleader${n}_org${orgIdInt}@gmail.com`);
      for (const [i, email] of leaderEmails.entries()) {
        await seedUser(landlordPrisma, tenantPrisma, orgIdInt, `Team Leader ${i + 1}`, email, 1000 + i, "Team Leader");
      }

      // 2. Agents (10 users)
      const agentEmails = Array.from({ length: 10 }, (_, i) => `agent${i + 1}_org${orgIdInt}@gmail.com`);
      for (const [i, email] of agentEmails.entries()) {
        await seedUser(landlordPrisma, tenantPrisma, orgIdInt, `Agent ${i + 1}`, email, 2000 + i, "Agent");
      }

      // 3. Generic Users (Remainder)
      // If TARGET < 14, this won't run, which is fine
      const genericCount = Math.max(0, TARGET - leaderEmails.length - agentEmails.length);
      
      for (let idx = 0; idx < genericCount; idx++) {
        const i = idx + 1;
        const email = makeEmail(i, orgIdInt);
        // Generic users also get Agent role? Or 'User'? Code says "Agent". sticking to it.
        await seedUser(landlordPrisma, tenantPrisma, orgIdInt, `User ${i}`, email, 3000 + i, "Agent");
        
        if ((idx + 1) % 10 === 0) console.log(`  Progress: ${idx + 1} generic users processed`);
      }
      
      console.log(`✅ Processed users for Org ${orgIdInt}`);
  } finally {
      await landlordPrisma.$disconnect();
      await tenantPrisma.$disconnect();
  }
}

async function seedUser(landlordPrisma: LandlordClient, tenantPrisma: any, orgId: number, name: string, email: string, phoneOffset: number, roleName: string) {
  // 1. Create in Landlord DB
  let landlordUser = await landlordPrisma.user.findUnique({ where: { email } });
  
  if (!landlordUser) {
    landlordUser = await landlordPrisma.user.create({
      data: {
        organizationId: orgId,
        name,
        email,
        phone: makeBDPhone(phoneOffset + orgId * 10000),
        password: bcrypt.hashSync("Password@123", 10),
        status: UserStatus.ACTIVE,
        is_active: true,
        email_verified: true,
      },
    });

    const role = await landlordPrisma.role.findFirst({
      where: { organizationId: orgId, name: roleName },
    });
    if (role) {
      const ur = await landlordPrisma.userRole.findUnique({
        where: { userId_roleId: { userId: landlordUser.id, roleId: role.id } }
      });
      if (!ur) {
        await landlordPrisma.userRole.create({
          data: { userId: landlordUser.id, roleId: role.id },
        });
      }
    }
  }

  // 2. Mirror to Tenant DB
  const customUserId = `OPT-${(phoneOffset + orgId * 10000).toString().padStart(6, '0')}`;
  console.log(`Debug: Processing ${email} -> userId: ${customUserId}, orgId: ${orgId}`);

  try {
     const tenantUser = await tenantPrisma.user.upsert({
       where: { email },
       update: {},
       create: {
         organizationId: orgId,
         name: landlordUser.name,
         email: landlordUser.email,
         phone: landlordUser.phone,
         password: landlordUser.password,
         userId: customUserId,
         status: 'ACTIVE',
         is_active: true,
         email_verified: true,
       }
     });

     // Sync Role to Tenant DB
     const tenantRole = await tenantPrisma.role.upsert({
        where: { name: roleName },
        update: {},
        create: {
            organizationId: orgId,
            name: roleName,
            isSystemRole: true 
        }
     });
     
     const urExists = await tenantPrisma.userRole.findUnique({
        where: { userId_roleId: { userId: tenantUser.id, roleId: tenantRole.id } }
     });

     if (!urExists) {
         await tenantPrisma.userRole.create({
            data: {
               userId: tenantUser.id,
               roleId: tenantRole.id
            }
         });
     }
  } catch (e: any) {
    console.error(`❌ Error syncing tenant user ${email}:`, e.message);
    throw e;
  }
}

main()
  .catch((err) => {
    console.error("❌ User seed failed:", err);
    process.exitCode = 1;
  });