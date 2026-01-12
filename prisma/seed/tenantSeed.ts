import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function runSeed(command: string, name: string) {
  console.log(`Running ${name}...`);
  try {
    const { stdout, stderr } = await execAsync(command);
    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);
    console.log(`✅ ${name} completed successfully`);
    return true;
  } catch (error: any) {
    console.error(`❌ ${name} failed:`, error.message);
    return false;
  }
}

async function main() {
  const orgId = process.env.CURRENT_ORG_ID;
  const orgSlug = process.env.CURRENT_ORG_SLUG;
  const dbUrl = process.env.DATABASE_URL;

  if (!orgId || !orgSlug || !dbUrl) {
    console.error('❌ Missing environment variables: CURRENT_ORG_ID, CURRENT_ORG_SLUG, DATABASE_URL');
    process.exit(1);
  }

  console.log(`🌱 Seeding Tenant: ${orgSlug} (ID: ${orgId})...`);

  // Default Landlord URL if not provided
  const landlordDbUrl = process.env.LANDLORD_DATABASE_URL || "mysql://root:password@localhost:3306/crm_landlord";

  const envVars = `CURRENT_ORG_ID=${orgId} CURRENT_ORG_SLUG=${orgSlug} DATABASE_URL=${dbUrl} LANDLORD_DATABASE_URL=${landlordDbUrl}`;

  const seeds = [
    { script: 'prisma/seed/seedSettings.ts', name: 'Settings' },
    { script: 'prisma/seed/seedUsersBulk.ts', name: 'Users' },
    { script: 'prisma/seed/seedProducts.ts', name: 'Products' },
    { script: 'prisma/seed/seedCustomers.ts', name: 'Customers' },
    { script: 'prisma/seed/seedAddresses.ts', name: 'Addresses' },
    { script: 'prisma/seed/seedOrders.ts', name: 'Orders' },
    { script: 'prisma/seed/seedPackages.ts', name: 'Packages' },
    { script: 'prisma/seed/seedAttendances.ts', name: 'Attendances' },
  ];

  for (const seed of seeds) {
    await runSeed(
      `${envVars} npx ts-node -r dotenv/config -P ./prisma/tsconfig.json ${seed.script}`,
      seed.name
    );
  }

  console.log(`✅ Seeding complete for tenant: ${orgSlug}`);
}

main();
