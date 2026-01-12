"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const organization_service_1 = require("../src/modules/organization/organization.service");
const landlord_1 = require("../node_modules/@prisma/client/landlord");
const prisma = new landlord_1.PrismaClient();
const orgService = new organization_service_1.OrganizationService();
async function main() {
    console.log("Starting verification...");
    // 1. Create a Subscription Plan
    const planSlug = "test-plan-prov";
    let plan = await prisma.subscriptionPlan.findUnique({ where: { slug: planSlug } });
    if (!plan) {
        console.log("Creating test plan...");
        plan = await prisma.subscriptionPlan.create({
            data: {
                name: "Test Plan Provisioning",
                slug: planSlug,
                priceMonthly: 0,
                priceYearly: 0,
                // currency: "USD", // Not in schema
                // interval: "MONTHLY", // Not in schema? Wait, let's check schema again.
                maxUsers: 5,
                maxCustomers: 100,
            },
        });
    }
    // 2. Create Organization
    const orgData = {
        name: "Test Org Provisioning",
        slug: "test-org-prov",
        email: "admin@testorg.com", // Org email
        phone: "1234567890",
        address: "123 Test St",
        ownerEmail: "admin@testorg.com", // Owner email
        ownerName: "Test Owner",
        ownerPassword: "password123",
        plan: planSlug,
    };
    // Clean up existing org if any
    const existingOrg = await prisma.organization.findUnique({ where: { slug: orgData.slug } });
    if (existingOrg) {
        console.log("Cleaning up existing org...");
        await prisma.organization.delete({ where: { slug: orgData.slug } });
        // Note: We are not dropping the tenant DB here, so provisioning might fail if DB exists.
        // But TenantProvisioningService handles existing DB gracefully (idempotency).
    }
    console.log("Creating organization...");
    try {
        const result = await orgService.createOrganization(orgData);
        console.log("Organization created successfully:", result);
    }
    catch (error) {
        console.error("Failed to create organization:", error);
        throw error;
    }
    // 3. Verify Tenant DB
    const dbName = `crm_tenant_${orgData.slug.replace(/-/g, '_')}`;
    console.log(`Verifying Tenant DB ${dbName}...`);
    // We can check if the DB exists by querying information_schema
    const result = await prisma.$queryRawUnsafe(`SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = '${dbName}'`);
    console.log("DB Check Result:", result);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
