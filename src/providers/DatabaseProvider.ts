import { PrismaClient } from "../../node_modules/@prisma/client/tenant";
import { createDatabaseLogger } from "../utils/logger";

const dbLogger = createDatabaseLogger();

export class TenantConnectionManager {
  private static instance: TenantConnectionManager;
  private clients: Map<string, PrismaClient> = new Map();

  private constructor() {}

  public static getInstance(): TenantConnectionManager {
    if (!TenantConnectionManager.instance) {
      TenantConnectionManager.instance = new TenantConnectionManager();
    }
    return TenantConnectionManager.instance;
  }

  public async getTenantClient(tenantSlug: string): Promise<PrismaClient> {
    if (this.clients.has(tenantSlug)) {
      return this.clients.get(tenantSlug)!;
    }

    // Construct database URL for the tenant
    // Assumes a naming convention like "crm_tenant_{slug}"
    // You might want to fetch the exact DB name from Landlord DB if stored there
    const dbName = `crm_tenant_${tenantSlug}`;
    const databaseUrl = process.env.DATABASE_URL?.replace(/\/[^/]+$/, `/${dbName}`);

    if (!databaseUrl) {
      throw new Error("DATABASE_URL environment variable is not set");
    }

    const client = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
      log: [
        { emit: "event", level: "query" },
        { emit: "event", level: "error" },
        { emit: "event", level: "info" },
        { emit: "event", level: "warn" },
      ],
    });

    // Setup logging (similar to main client)
    if (process.env.NODE_ENV !== "production") {
      client.$on("query" as never, (e: any) => {
        dbLogger.debug({ ...e, tenant: tenantSlug }, "Tenant DB query");
      });
    }

    this.clients.set(tenantSlug, client);
    return client;
  }

  public async disconnectAll() {
    for (const client of this.clients.values()) {
      await client.$disconnect();
    }
    this.clients.clear();
  }
}
