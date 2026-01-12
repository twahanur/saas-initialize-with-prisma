/*
  Warnings:

  - You are about to drop the column `organizationId` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `AgentCustomerAssignment` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Category` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Complain` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `ContactLog` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `GroupCustomerAssignment` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `LeaderBatch` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `LeaderCustomerAssignment` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `LeaderGroup` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Package` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `Role` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `SubCategory` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `TeamMember` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `TeamTarget` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `attendance_breaks` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `attendances` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `audit_logs` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `courier_returns` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `couriers` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `customer_reminders` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `notifications` table. All the data in the column will be lost.
  - You are about to drop the column `organizationId` on the `push_subscriptions` table. All the data in the column will be lost.
  - You are about to drop the `organization_invitations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `organizations` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[name]` on the table `Category` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[slug]` on the table `Category` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[phone]` on the table `Customer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[customerId]` on the table `Customer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[leaderId,name]` on the table `LeaderGroup` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[sku]` on the table `Package` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[sku]` on the table `Product` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name]` on the table `Role` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[slug]` on the table `SubCategory` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[agentId]` on the table `TeamMember` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[phone]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "public"."Address" DROP CONSTRAINT "Address_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."AgentCustomerAssignment" DROP CONSTRAINT "AgentCustomerAssignment_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Category" DROP CONSTRAINT "Category_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Complain" DROP CONSTRAINT "Complain_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ContactLog" DROP CONSTRAINT "ContactLog_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Customer" DROP CONSTRAINT "Customer_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."GroupCustomerAssignment" DROP CONSTRAINT "GroupCustomerAssignment_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."LeaderBatch" DROP CONSTRAINT "LeaderBatch_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."LeaderCustomerAssignment" DROP CONSTRAINT "LeaderCustomerAssignment_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."LeaderGroup" DROP CONSTRAINT "LeaderGroup_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Order" DROP CONSTRAINT "Order_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Package" DROP CONSTRAINT "Package_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Product" DROP CONSTRAINT "Product_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Role" DROP CONSTRAINT "Role_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."SubCategory" DROP CONSTRAINT "SubCategory_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."TeamMember" DROP CONSTRAINT "TeamMember_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."TeamTarget" DROP CONSTRAINT "TeamTarget_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."User" DROP CONSTRAINT "User_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."attendance_breaks" DROP CONSTRAINT "attendance_breaks_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."attendances" DROP CONSTRAINT "attendances_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."audit_logs" DROP CONSTRAINT "audit_logs_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."courier_returns" DROP CONSTRAINT "courier_returns_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."couriers" DROP CONSTRAINT "couriers_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."customer_reminders" DROP CONSTRAINT "customer_reminders_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."notifications" DROP CONSTRAINT "notifications_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."organization_invitations" DROP CONSTRAINT "organization_invitations_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."push_subscriptions" DROP CONSTRAINT "push_subscriptions_organizationId_fkey";

-- DropIndex
DROP INDEX "public"."Address_organizationId_idx";

-- DropIndex
DROP INDEX "public"."AgentCustomerAssignment_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Category_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Category_organizationId_name_key";

-- DropIndex
DROP INDEX "public"."Category_organizationId_slug_key";

-- DropIndex
DROP INDEX "public"."Complain_organizationId_idx";

-- DropIndex
DROP INDEX "public"."ContactLog_batchId_customerId_outcome_idx";

-- DropIndex
DROP INDEX "public"."ContactLog_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Customer_organizationId_customerId_key";

-- DropIndex
DROP INDEX "public"."Customer_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Customer_organizationId_phone_key";

-- DropIndex
DROP INDEX "public"."GroupCustomerAssignment_organizationId_idx";

-- DropIndex
DROP INDEX "public"."LeaderBatch_organizationId_idx";

-- DropIndex
DROP INDEX "public"."LeaderCustomerAssignment_organizationId_idx";

-- DropIndex
DROP INDEX "public"."LeaderGroup_organizationId_idx";

-- DropIndex
DROP INDEX "public"."LeaderGroup_organizationId_leaderId_name_key";

-- DropIndex
DROP INDEX "public"."Order_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Order_organizationId_orderDate_idx";

-- DropIndex
DROP INDEX "public"."Package_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Package_organizationId_sku_key";

-- DropIndex
DROP INDEX "public"."Product_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Product_organizationId_sku_key";

-- DropIndex
DROP INDEX "public"."Role_organizationId_idx";

-- DropIndex
DROP INDEX "public"."Role_organizationId_name_key";

-- DropIndex
DROP INDEX "public"."SubCategory_organizationId_idx";

-- DropIndex
DROP INDEX "public"."SubCategory_organizationId_slug_key";

-- DropIndex
DROP INDEX "public"."TeamMember_organizationId_agentId_key";

-- DropIndex
DROP INDEX "public"."TeamMember_organizationId_idx";

-- DropIndex
DROP INDEX "public"."TeamTarget_organizationId_idx";

-- DropIndex
DROP INDEX "public"."User_isSuperAdmin_idx";

-- DropIndex
DROP INDEX "public"."User_organizationId_email_key";

-- DropIndex
DROP INDEX "public"."User_organizationId_idx";

-- DropIndex
DROP INDEX "public"."User_organizationId_phone_key";

-- DropIndex
DROP INDEX "public"."User_organizationId_userId_key";

-- DropIndex
DROP INDEX "public"."attendance_breaks_organizationId_idx";

-- DropIndex
DROP INDEX "public"."attendances_organizationId_idx";

-- DropIndex
DROP INDEX "public"."audit_logs_organizationId_idx";

-- DropIndex
DROP INDEX "public"."courier_returns_organizationId_idx";

-- DropIndex
DROP INDEX "public"."couriers_organizationId_idx";

-- DropIndex
DROP INDEX "public"."customer_reminders_organizationId_idx";

-- DropIndex
DROP INDEX "public"."notifications_organizationId_idx";

-- DropIndex
DROP INDEX "public"."push_subscriptions_organizationId_idx";

-- AlterTable
ALTER TABLE "Address" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "AgentCustomerAssignment" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Category" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Complain" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "ContactLog" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Customer" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "GroupCustomerAssignment" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "LeaderBatch" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "LeaderCustomerAssignment" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "LeaderGroup" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Package" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "Role" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "SubCategory" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "TeamMember" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "TeamTarget" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "attendance_breaks" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "attendances" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "audit_logs" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "courier_returns" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "couriers" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "customer_reminders" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "notifications" DROP COLUMN "organizationId";

-- AlterTable
ALTER TABLE "push_subscriptions" DROP COLUMN "organizationId";

-- DropTable
DROP TABLE "public"."organization_invitations";

-- DropTable
DROP TABLE "public"."organizations";

-- DropEnum
DROP TYPE "public"."SubscriptionPlan";

-- CreateIndex
CREATE INDEX "AgentCustomerAssignment_agentId_idx" ON "AgentCustomerAssignment"("agentId");

-- CreateIndex
CREATE INDEX "AgentCustomerAssignment_agentId_status_idx" ON "AgentCustomerAssignment"("agentId", "status");

-- CreateIndex
CREATE INDEX "AgentCustomerAssignment_customerId_idx" ON "AgentCustomerAssignment"("customerId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "ContactLog_customerId_idx" ON "ContactLog"("customerId");

-- CreateIndex
CREATE INDEX "ContactLog_batchId_customerId_idx" ON "ContactLog"("batchId", "customerId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_phone_key" ON "Customer"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_customerId_key" ON "Customer"("customerId");

-- CreateIndex
CREATE INDEX "LeaderBatch_status_idx" ON "LeaderBatch"("status");

-- CreateIndex
CREATE INDEX "LeaderBatch_leaderId_status_idx" ON "LeaderBatch"("leaderId", "status");

-- CreateIndex
CREATE INDEX "LeaderCustomerAssignment_customerId_idx" ON "LeaderCustomerAssignment"("customerId");

-- CreateIndex
CREATE INDEX "LeaderCustomerAssignment_batchId_status_idx" ON "LeaderCustomerAssignment"("batchId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "LeaderGroup_leaderId_name_key" ON "LeaderGroup"("leaderId", "name");

-- CreateIndex
CREATE INDEX "Order_agentId_idx" ON "Order"("agentId");

-- CreateIndex
CREATE INDEX "Order_customerId_idx" ON "Order"("customerId");

-- CreateIndex
CREATE INDEX "Order_agentId_orderDate_idx" ON "Order"("agentId", "orderDate");

-- CreateIndex
CREATE UNIQUE INDEX "Package_sku_key" ON "Package"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SubCategory_slug_key" ON "SubCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_agentId_key" ON "TeamMember"("agentId");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_is_active_idx" ON "User"("is_active");
