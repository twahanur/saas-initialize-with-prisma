"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const landlord_1 = require("../node_modules/@prisma/client/landlord");
// import { PrismaClient as TenantClient } from '../../node_modules/@prisma/client/tenant'; // Not needed for landlord logic
const subscription_service_1 = require("../src/modules/organization/subscription.service");
const landlordPrisma = new landlord_1.PrismaClient();
async function main() {
    console.log('🚀 Starting Manual Payment Verification...');
    // 1. Setup Data
    // Find an organization
    const org = await landlordPrisma.organization.findFirst();
    if (!org) {
        console.error('❌ No organization found. Run seeds first.');
        return;
    }
    console.log(`organization: ${org.name} (${org.id})`);
    // Find a plan
    const plan = await landlordPrisma.subscriptionPlan.findFirst({ where: { slug: 'professional' } });
    if (!plan) {
        console.error('❌ No plan found.');
        return;
    }
    console.log(`Plan: ${plan.name} (${plan.id}) - Price: ${plan.priceMonthly}`);
    // 2. Tenant initiates payment
    console.log('\nTesting: initiateManualPayment...');
    const payment = await subscription_service_1.subscriptionService.initiateManualPayment(org.id, plan.id, 'MONTHLY', 'TXN_TEST_12345', 'https://example.com/proof.jpg');
    console.log(`✅ Payment initiated: ID ${payment.id}, Status: ${payment.status}, Amount: ${payment.amount}`);
    if (payment.status !== 'PENDING')
        throw new Error('Payment status should be PENDING');
    // 3. Admin Lists Pending
    console.log('\nTesting: getPendingPayments...');
    const pending = await subscription_service_1.subscriptionService.getPendingPayments();
    const found = pending.find(p => p.id === payment.id);
    if (!found)
        throw new Error('Payment not found in pending list');
    console.log('✅ Payment found in pending list');
    // 4. Admin Approves (Admin ID 1)
    console.log('\nTesting: approvePayment...');
    const approved = await subscription_service_1.subscriptionService.approvePayment(payment.id, 1);
    console.log(`✅ Payment approved: Status: ${approved.status}`);
    if (approved.status !== 'PAID')
        throw new Error('Payment status should be PAID');
    // 5. Verify Organization Update
    const updatedOrg = await landlordPrisma.organization.findUnique({ where: { id: org.id } });
    console.log('\nVerifying Organization State:');
    console.log(`Plan ID: ${updatedOrg?.planId} (Expected: ${plan.id})`);
    console.log(`Expires At: ${updatedOrg?.planExpiresAt}`);
    if (updatedOrg?.planId !== plan.id)
        throw new Error('Organization plan not updated');
    if (!updatedOrg?.planExpiresAt || updatedOrg.planExpiresAt <= new Date())
        throw new Error('Organization expiry not updated');
    console.log('\n🎉 Verification Successful!');
}
main()
    .catch(e => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await landlordPrisma.$disconnect();
});
