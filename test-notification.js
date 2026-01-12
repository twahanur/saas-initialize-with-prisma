"use strict";
// test-notifications.ts (in backend root)
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const notification_service_1 = require("./src/modules/notification/notification.service");
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
function testNotifications() {
    return __awaiter(this, void 0, void 0, function* () {
        console.log("🧪 Testing Notification System...\n");
        // Get a test user (agent)
        const agent = yield prisma.user.findFirst({
            where: { roleId: 3 }, // Agent role
        });
        if (!agent) {
            console.log("❌ No agent found. Create an agent first.");
            return;
        }
        console.log(`✅ Testing with Agent: ${agent.name} (ID: ${agent.id})\n`);
        try {
            // Test 1: Order Placed Notification
            console.log("📦 Test 1: Order Placed Notification");
            yield notification_service_1.notificationService.notifyOrderPlaced({
                orderId: 999,
                customerId: 1,
                agentId: agent.id,
                customerName: "Test Customer",
                totalAmount: 15000,
            });
            console.log("✅ Order notification sent\n");
            // Test 2: Customer Assigned Notification
            console.log("👥 Test 2: Customer Assigned Notification");
            yield notification_service_1.notificationService.notifyCustomersAssigned({
                agentId: agent.id,
                agentName: agent.name,
                customerCount: 5,
                teamLeaderId: 2,
                teamLeaderName: "Team Leader",
            });
            console.log("✅ Customer assignment notification sent\n");
            // Test 3: Commission Calculated Notification
            console.log("💰 Test 3: Commission Notification");
            yield notification_service_1.notificationService.notifyCommissionCalculated({
                agentId: agent.id,
                agentName: agent.name,
                amount: 5000,
                period: "October 2023",
            });
            console.log("✅ Commission notification sent\n");
            // Test 4: High Value Order (Admin notification)
            console.log("🚨 Test 4: High Value Order Alert");
            yield notification_service_1.notificationService.notifyHighValueOrder({
                orderId: 888,
                customerId: 1,
                customerName: "VIP Customer",
                amount: 75000,
            });
            console.log("✅ High-value order alert sent to admins\n");
            // Check notifications created
            const notifications = yield prisma.notification.findMany({
                where: { userId: agent.id },
                orderBy: { createdAt: "desc" },
                take: 10,
            });
            console.log(`\n📊 Total notifications for agent: ${notifications.length}`);
            console.log("\n✅ All tests completed successfully!");
            console.log("\n🔍 Check your frontend to see notifications!");
        }
        catch (error) {
            console.error("❌ Test failed:", error);
        }
        finally {
            yield prisma.$disconnect();
        }
    });
}
// Run tests
testNotifications();
