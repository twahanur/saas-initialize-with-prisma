import prisma from "../config/database"; // Landlord client
import { TenantConnectionManager } from "../providers/DatabaseProvider";
import { exec } from "child_process";
import util from "util";

const execAsync = util.promisify(exec);

export class TenantProvisioningService {
  /**
   * Provisions a new tenant database and runs migrations
   */
  public async provisionTenant(slug: string): Promise<void> {
    const dbName = `crm_tenant_${slug}`;
    
    // 1. Create Database
    // Note: The DB user must have CREATEDB privilege
    try {
      await prisma.$executeRawUnsafe(`CREATE DATABASE \`${dbName}\``);
      console.log(`Database ${dbName} created successfully.`);
    } catch (error: any) {
      // Ignore if already exists (idempotency)
      if (error.code === 'P2010' || error.meta?.code === '1007') { // P2010 is raw query error, 1007 is MySQL specific
        console.log(`Database ${dbName} already exists.`);
      } else {
        throw error;
      }
    }

    // 2. Run Migrations
    // We need to run `prisma migrate deploy` against the new DB
    // We can construct the connection string dynamically
    const databaseUrl = process.env.DATABASE_URL?.replace(/\/[^/]+$/, `/${dbName}`);
    
    if (!databaseUrl) {
      throw new Error("DATABASE_URL not set");
    }

    try {
      // Run prisma migrate deploy pointing to the tenant schema
      // We use the 'tenant' schema folder
      const command = `DATABASE_URL="${databaseUrl}" npx prisma migrate deploy --schema=./prisma/tenant/schema`;
      
      console.log(`Running migrations for ${dbName}...`);
      await execAsync(command);
      console.log(`Migrations completed for ${dbName}.`);
      
    } catch (error) {
      console.error(`Failed to migrate tenant ${slug}:`, error);
      throw new Error("Tenant migration failed");
    }
  }
}
