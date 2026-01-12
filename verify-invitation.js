"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const organization_service_1 = require("../src/modules/organization/organization.service");
const landlord_1 = require("../node_modules/@prisma/client/landlord");
const DatabaseProvider_1 = require("../src/providers/DatabaseProvider");
const prisma = new landlord_1.PrismaClient();
const orgService = new organization_service_1.OrganizationService();
async function main() {
    console.log("Starting invitation verification...");
    const orgSlug = "test-org-prov";
    const inviteEmail = "invited-user@testorg.com";
    const invitePassword = "password123";
    const inviteName = "Invited User";
    // 1. Get Organization
    const org = await prisma.organization.findUnique({ where: { slug: orgSlug } });
    if (!org) {
        throw new Error(`Organization ${orgSlug} not found. Run verify-provisioning.ts first.`);
    }
    // 2. Get Owner Role from Landlord DB
    // We need a role to invite with. Let's assume 'Owner' role exists or create a dummy one.
    // In a real scenario, we'd have a seed for Landlord roles too.
    let ownerRole = await prisma.role.findFirst({ where: { name: 'Owner', organizationId: org.id } });
    if (!ownerRole) {
        console.log("Creating Owner role in Landlord DB...");
        ownerRole = await prisma.role.create({
            data: {
                name: 'Owner',
                description: 'Owner Role',
                organizationId: org.id,
                isSystemRole: false
            }
        });
    }
    // 3. Clean up previous invites/users
    console.log("Cleaning up previous data...");
    await prisma.organizationInvitation.deleteMany({ where: { email: inviteEmail } });
    await prisma.user.deleteMany({ where: { email: inviteEmail } });
    // Clean up Tenant User
    const tenantManager = DatabaseProvider_1.TenantConnectionManager.getInstance();
    const tenantClient = await tenantManager.getTenantClient(orgSlug);
    await tenantClient.user.deleteMany({ where: { email: inviteEmail } });
    // 4. Invite User
    console.log("Inviting user...");
    // We need a valid invitedBy user ID. Let's use the org owner.
    const orgOwner = await prisma.user.findFirst({ where: { organizationId: org.id } });
    if (!orgOwner) {
        throw new Error("Organization owner not found");
    }
    const invitation = await orgService.inviteUser(org.id, {
        email: inviteEmail,
        roleId: ownerRole.id,
        invitedBy: orgOwner.id
    });
    console.log("Invitation created:", invitation.token);
    // 5. Accept Invitation
    console.log("Accepting invitation...");
    const newUser = await orgService.acceptInvitation(invitation.token, invitePassword, inviteName);
    console.log("User created in Landlord DB:", newUser.user.id);
    // 6. Verify Tenant DB
    console.log("Verifying Tenant DB...");
    const tenantUser = await tenantClient.user.findFirst({
        where: { email: inviteEmail },
        include: { roles: { include: { role: true } } }
    });
    if (!tenantUser) {
        throw new Error("User not found in Tenant DB");
    }
    console.log("User found in Tenant DB:", tenantUser.userId);
    if (tenantUser.roles.length === 0) {
        throw new Error("User has no roles in Tenant DB");
    }
    console.log("User role in Tenant DB:", tenantUser.roles[0].role.name);
    if (tenantUser.roles[0].role.name !== 'Owner') {
        throw new Error(`Expected role 'Owner', got '${tenantUser.roles[0].role.name}'`);
    }
    console.log("Verification successful!");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
