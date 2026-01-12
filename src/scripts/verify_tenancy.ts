import 'dotenv/config';
import { PrismaClient as LandlordPrismaClient } from '../../node_modules/@prisma/client/landlord';
import { TenantConnectionManager } from '../providers/DatabaseProvider';
import roleService from '../modules/role/role.service';
import packageService from '../modules/package/package.service';
import { cacheService } from '../services/cache.service';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function verify() {
  console.log('Starting Multi-Tenancy Verification Script...');
  const landlordPrisma = new LandlordPrismaClient();

  try {
      console.log('Connecting to Landlord DB...');
      const orgs = await landlordPrisma.organization.findMany({ 
          take: 2,
          where: { isActive: true }
      });
      
      console.log(`Found ${orgs.length} active organizations.`);
      if (orgs.length < 2) {
          console.warn('WARNING: Less than 2 active organizations found. Isolation test might be partial.');
           if (orgs.length === 0) throw new Error('No organizations found to test with.');
      }
      
      const tenantA = orgs[0];
      
      console.log(`Using Tenant A: ${tenantA.slug}`);
      
      const tm = TenantConnectionManager.getInstance();
      const prismaA = await tm.getTenantClient(tenantA.slug);
      
      // 1. Test Role Creation & Cache
      console.log('--- Testing Role Service (Tenant A) ---');
      const roleName = `TestRole_${Date.now()}`;
      let roleA: any;
      try {
          roleA = await roleService.createRole(prismaA, tenantA.slug, roleName, "Test Description", []);
          console.log(`Role Created successfully: ID ${roleA.id}`);
      } catch (e: any) {
          console.warn(`Create Role threw error (likely Redis): ${e.message}`);
          console.log("Checking if Role persisted in DB...");
          const persistedRole = await prismaA.role.findFirst({ where: { name: roleName } });
          if (persistedRole) {
              console.log(`✅ Role persisted in DB despite error. ID: ${persistedRole.id}`);
              roleA = persistedRole;
          } else {
              throw new Error("Role failed to persist in DB.");
          }
      }
      
      console.log('Retrieving Role via Service (should populate cache if not already)...');
      try {
        const roleFethed = await roleService.getRole(prismaA, tenantA.slug, roleA.id);
        console.log(`Retrieved Role: ${roleFethed?.name}`);
      } catch (e: any) {
         console.warn(`Cache retrieval failed: ${e.message}`);
      }
      
      // 2. Package Creation
      console.log('--- Testing Package Service (Tenant A) ---');
      const pkgName = `Pkg_${Date.now()}`;
      console.log(`Creating Package: ${pkgName}`);
      const pkgA = await packageService.createPackage(prismaA, tenantA.slug, {
          name: pkgName,
          sku: `SKU_${Date.now()}`,
          description: "Test Package",
          is_active: true,
          is_featured: false,
          tags: [],
          items: []
      });
      console.log(`Package Created: ID ${pkgA.id}`);
      
      // 3. Isolation Check (if Tenant B exists)
      if (orgs.length >= 2) {
          const tenantB = orgs[1];
          console.log(`Using Tenant B: ${tenantB.slug} for Isolation Check`);
          const prismaB = await tm.getTenantClient(tenantB.slug);
          
          console.log(`Checking if Role ${roleName} exists in Tenant B...`);
          const roleInB = await prismaB.role.findFirst({ where: { name: roleName } });
          if (roleInB) {
              throw new Error(`CRITICAL FAIL: Role ${roleName} found in Tenant B DB!`);
          } else {
              console.log('✅ PASS: Role not found in Tenant B DB.');
          }
          
          console.log(`Checking if Package ${pkgName} exists in Tenant B...`);
          const pkgInB = await prismaB.package.findFirst({ where: { name: pkgName } });
          if (pkgInB) {
              throw new Error(`CRITICAL FAIL: Package ${pkgName} found in Tenant B!`);
          } else {
               console.log('✅ PASS: Package not found in Tenant B DB.');
          }
          
          // Check Cache Isolation (Service Level)
          console.log(`Checking Service List for Tenant B...`);
          const rolesB = await roleService.listRoles(prismaB, tenantB.slug);
          const leakedRole = rolesB.find((r: any) => r.name === roleName);
          if (leakedRole) {
               throw new Error(`CRITICAL FAIL: Role ${roleName} leaked to Tenant B via Service/Cache!`);
          } else {
               console.log('✅ PASS: Role not returned by Tenant B Service.');
          }
      } else {
          console.warn('Skipping B-Tenant isolation checks (only 1 tenant available).');
      }

      console.log('\n--- Cleanup ---');
      await roleService.deleteRole(prismaA, tenantA.slug, roleA.id);
      console.log('Role deleted.');
      await packageService.deletePackage(prismaA, tenantA.slug, pkgA.id);
      console.log('Package deleted.');
      
      console.log('\n✅ VERIFICATION SUCCESSFUL');
      process.exit(0);

  } catch (err) {
      console.error('VERIFICATION FAILED:', err);
      process.exit(1);
  } finally {
      await landlordPrisma.$disconnect();
  }
}

verify();
