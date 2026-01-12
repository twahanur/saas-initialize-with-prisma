/*
  Multi-Tenancy Migration - Modified for existing data
  This migration:
  1. Creates the organizations table and enum FIRST
  2. Inserts a default organization for existing data
  3. Adds organizationId columns as NULLABLE
  4. Updates all existing rows with default organization
  5. Sets organizationId to NOT NULL
  6. Creates indexes and foreign keys
*/

-- CreateEnum
CREATE TYPE "SubscriptionPlan" AS ENUM ('FREE', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE');

-- CreateTable (FIRST - before adding foreign keys)
CREATE TABLE "organizations" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "logo_url" TEXT,
    "logo_public_id" TEXT,
    "website" TEXT,
    "plan" "SubscriptionPlan" NOT NULL DEFAULT 'FREE',
    "planExpiresAt" TIMESTAMP(3),
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "maxUsers" INTEGER NOT NULL DEFAULT 5,
    "maxCustomers" INTEGER NOT NULL DEFAULT 1000,
    "maxProducts" INTEGER NOT NULL DEFAULT 100,
    "maxOrdersPerMonth" INTEGER NOT NULL DEFAULT 500,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Dhaka',
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "apiKey" TEXT NOT NULL,
    "apiKeyHash" TEXT,
    "allowedDomains" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ipWhitelist" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "suspendedAt" TIMESTAMP(3),
    "suspendedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "trialEndsAt" TIMESTAMP(3),

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- Insert default organization for existing data
INSERT INTO "organizations" ("name", "slug", "email", "plan", "maxUsers", "maxCustomers", "maxProducts", "maxOrdersPerMonth", "apiKey", "isActive", "createdAt", "updatedAt")
VALUES ('Default Organization', 'default', 'admin@optiluxbd.com', 'ENTERPRISE', 1000, 100000, 10000, 100000, 'default-api-key-' || gen_random_uuid()::text, true, NOW(), NOW());

-- DropIndex (old unique constraints that need to include organizationId)
DROP INDEX IF EXISTS "public"."Category_slug_key";
DROP INDEX IF EXISTS "public"."Customer_customerId_key";
DROP INDEX IF EXISTS "public"."LeaderGroup_leaderId_name_key";
DROP INDEX IF EXISTS "public"."Package_sku_key";
DROP INDEX IF EXISTS "public"."Product_sku_key";
DROP INDEX IF EXISTS "public"."Role_name_key";
DROP INDEX IF EXISTS "public"."SubCategory_slug_key";
DROP INDEX IF EXISTS "public"."TeamMember_agentId_key";
DROP INDEX IF EXISTS "public"."User_email_key";
DROP INDEX IF EXISTS "public"."User_phone_key";
DROP INDEX IF EXISTS "public"."User_userId_key";

-- Step 1: Add organizationId columns as NULLABLE first
ALTER TABLE "Address" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "AgentCustomerAssignment" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "Category" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "Complain" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "ContactLog" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "Customer" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "GroupCustomerAssignment" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "LeaderBatch" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "LeaderCustomerAssignment" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "LeaderGroup" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "Order" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "Package" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "Product" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "SubCategory" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "TeamMember" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "TeamTarget" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "User" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "attendance_breaks" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "attendances" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "audit_logs" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "courier_returns" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "couriers" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "customer_reminders" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "notifications" ADD COLUMN "organizationId" INTEGER;
ALTER TABLE "push_subscriptions" ADD COLUMN "organizationId" INTEGER;

-- Role has special handling (isSystemRole column + nullable organizationId for system roles)
ALTER TABLE "Role" ADD COLUMN "isSystemRole" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Role" ADD COLUMN "organizationId" INTEGER;

-- Step 2: Update all existing rows with default organization (id = 1)
UPDATE "Address" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "AgentCustomerAssignment" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Category" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Complain" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "ContactLog" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Customer" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "GroupCustomerAssignment" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "LeaderBatch" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "LeaderCustomerAssignment" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "LeaderGroup" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Order" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Package" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Product" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "SubCategory" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "TeamMember" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "TeamTarget" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "User" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "attendance_breaks" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "attendances" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "audit_logs" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "courier_returns" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "couriers" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "customer_reminders" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "notifications" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "push_subscriptions" SET "organizationId" = 1 WHERE "organizationId" IS NULL;
UPDATE "Role" SET "organizationId" = 1 WHERE "organizationId" IS NULL;

-- Step 3: Now set columns to NOT NULL (except Role which stays nullable for system roles)
ALTER TABLE "Address" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "AgentCustomerAssignment" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Category" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Complain" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "ContactLog" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Customer" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "GroupCustomerAssignment" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "LeaderBatch" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "LeaderCustomerAssignment" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "LeaderGroup" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Order" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Package" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "SubCategory" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "TeamMember" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "TeamTarget" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "User" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "attendance_breaks" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "attendances" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "audit_logs" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "courier_returns" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "couriers" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "customer_reminders" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "notifications" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "push_subscriptions" ALTER COLUMN "organizationId" SET NOT NULL;

-- CreateTable
CREATE TABLE "organization_invitations" (
    "id" SERIAL NOT NULL,
    "organizationId" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "roleId" INTEGER,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "invitedBy" INTEGER NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_email_key" ON "organizations"("email");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_stripeCustomerId_key" ON "organizations"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_apiKey_key" ON "organizations"("apiKey");

-- CreateIndex
CREATE INDEX "organizations_slug_idx" ON "organizations"("slug");

-- CreateIndex
CREATE INDEX "organizations_isActive_idx" ON "organizations"("isActive");

-- CreateIndex
CREATE INDEX "organizations_plan_idx" ON "organizations"("plan");

-- CreateIndex
CREATE UNIQUE INDEX "organization_invitations_token_key" ON "organization_invitations"("token");

-- CreateIndex
CREATE INDEX "organization_invitations_token_idx" ON "organization_invitations"("token");

-- CreateIndex
CREATE INDEX "organization_invitations_email_idx" ON "organization_invitations"("email");

-- CreateIndex
CREATE UNIQUE INDEX "organization_invitations_organizationId_email_key" ON "organization_invitations"("organizationId", "email");

-- CreateIndex
CREATE INDEX "Address_organizationId_idx" ON "Address"("organizationId");

-- CreateIndex
CREATE INDEX "AgentCustomerAssignment_organizationId_idx" ON "AgentCustomerAssignment"("organizationId");

-- CreateIndex
CREATE INDEX "Category_organizationId_idx" ON "Category"("organizationId");

-- Handle duplicate category data using DO block (safe for empty tables)
DO $$
BEGIN
    -- Handle duplicate category slugs: Keep only the most recent
    DELETE FROM "Category" a USING "Category" b
    WHERE a.slug = b.slug
      AND a.slug IS NOT NULL
      AND a.id < b.id;

    -- Handle duplicate category names: Keep only the most recent
    DELETE FROM "Category" a USING "Category" b
    WHERE a.name = b.name
      AND a.name IS NOT NULL
      AND a.id < b.id;
END $$;

-- CreateIndex
CREATE UNIQUE INDEX "Category_organizationId_slug_key" ON "Category"("organizationId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Category_organizationId_name_key" ON "Category"("organizationId", "name");

-- CreateIndex
CREATE INDEX "Complain_organizationId_idx" ON "Complain"("organizationId");

-- CreateIndex
CREATE INDEX "ContactLog_organizationId_idx" ON "ContactLog"("organizationId");

-- CreateIndex
CREATE INDEX "Customer_organizationId_idx" ON "Customer"("organizationId");

-- Handle duplicate data before creating unique indexes
-- Use DO block to safely handle duplicates (only run if data exists)
DO $$
DECLARE
    dup_record RECORD;
    keep_id INTEGER;
BEGIN
    -- Handle duplicate phone numbers: Keep the one with highest id
    -- First update foreign key references to point to the newest record
    FOR dup_record IN 
        SELECT phone, array_agg(id ORDER BY id DESC) as ids
        FROM "Customer"
        WHERE phone IS NOT NULL
        GROUP BY phone
        HAVING COUNT(*) > 1
    LOOP
        keep_id := dup_record.ids[1];  -- Keep the newest (highest id)
        
        -- Update all foreign key references to point to the kept record
        UPDATE "LeaderCustomerAssignment" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "AgentCustomerAssignment" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "GroupCustomerAssignment" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "Order" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "ContactLog" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "Address" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "customer_reminders" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        -- Delete duplicate records
        DELETE FROM "Customer" WHERE id = ANY(dup_record.ids[2:]);
    END LOOP;
    
    -- Handle duplicate customerId (string) values
    FOR dup_record IN 
        SELECT "customerId" as cust_id, array_agg(id ORDER BY id DESC) as ids
        FROM "Customer"
        WHERE "customerId" IS NOT NULL
        GROUP BY "customerId"
        HAVING COUNT(*) > 1
    LOOP
        keep_id := dup_record.ids[1];  -- Keep the newest (highest id)
        
        -- Update all foreign key references to point to the kept record
        UPDATE "LeaderCustomerAssignment" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "AgentCustomerAssignment" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "GroupCustomerAssignment" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "Order" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "ContactLog" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "Address" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        UPDATE "customer_reminders" SET "customerId" = keep_id 
        WHERE "customerId" = ANY(dup_record.ids[2:]);
        
        -- Delete duplicate records
        DELETE FROM "Customer" WHERE id = ANY(dup_record.ids[2:]);
    END LOOP;
END $$;

-- CreateIndex
CREATE UNIQUE INDEX "Customer_organizationId_customerId_key" ON "Customer"("organizationId", "customerId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_organizationId_phone_key" ON "Customer"("organizationId", "phone");

-- CreateIndex
CREATE INDEX "GroupCustomerAssignment_organizationId_idx" ON "GroupCustomerAssignment"("organizationId");

-- CreateIndex
CREATE INDEX "LeaderBatch_organizationId_idx" ON "LeaderBatch"("organizationId");

-- CreateIndex
CREATE INDEX "LeaderCustomerAssignment_organizationId_idx" ON "LeaderCustomerAssignment"("organizationId");

-- CreateIndex
CREATE INDEX "LeaderGroup_organizationId_idx" ON "LeaderGroup"("organizationId");

-- Handle duplicate LeaderGroup (leaderId + name): Keep only the most recent
DELETE FROM "LeaderGroup" a USING "LeaderGroup" b
WHERE a."leaderId" = b."leaderId"
  AND a.name = b.name
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "LeaderGroup_organizationId_leaderId_name_key" ON "LeaderGroup"("organizationId", "leaderId", "name");

-- CreateIndex
CREATE INDEX "Order_organizationId_idx" ON "Order"("organizationId");

-- CreateIndex
CREATE INDEX "Order_organizationId_orderDate_idx" ON "Order"("organizationId", "orderDate");

-- CreateIndex
CREATE INDEX "Package_organizationId_idx" ON "Package"("organizationId");

-- Handle duplicate Package SKUs: Keep only the most recent
DELETE FROM "Package" a USING "Package" b
WHERE a.sku = b.sku
  AND a.sku IS NOT NULL
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "Package_organizationId_sku_key" ON "Package"("organizationId", "sku");

-- CreateIndex
CREATE INDEX "Product_organizationId_idx" ON "Product"("organizationId");

-- Handle duplicate Product SKUs: Keep only the most recent
DELETE FROM "Product" a USING "Product" b
WHERE a.sku = b.sku
  AND a.sku IS NOT NULL
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "Product_organizationId_sku_key" ON "Product"("organizationId", "sku");

-- CreateIndex
CREATE INDEX "Role_organizationId_idx" ON "Role"("organizationId");

-- Handle duplicate Role names: Keep only the most recent
DELETE FROM "Role" a USING "Role" b
WHERE a.name = b.name
  AND a.name IS NOT NULL
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "Role_organizationId_name_key" ON "Role"("organizationId", "name");

-- CreateIndex
CREATE INDEX "SubCategory_organizationId_idx" ON "SubCategory"("organizationId");

-- Handle duplicate SubCategory slugs: Keep only the most recent
DELETE FROM "SubCategory" a USING "SubCategory" b
WHERE a.slug = b.slug
  AND a.slug IS NOT NULL
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "SubCategory_organizationId_slug_key" ON "SubCategory"("organizationId", "slug");

-- CreateIndex
CREATE INDEX "TeamMember_organizationId_idx" ON "TeamMember"("organizationId");

-- Handle duplicate TeamMember agentIds: Keep only the most recent
DELETE FROM "TeamMember" a USING "TeamMember" b
WHERE a."agentId" = b."agentId"
  AND a."agentId" IS NOT NULL
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_organizationId_agentId_key" ON "TeamMember"("organizationId", "agentId");

-- CreateIndex
CREATE INDEX "TeamTarget_organizationId_idx" ON "TeamTarget"("organizationId");

-- CreateIndex
CREATE INDEX "User_organizationId_idx" ON "User"("organizationId");

-- Handle duplicate user emails: Keep only the most recent user for each email
DELETE FROM "User" a USING "User" b
WHERE a.email = b.email
  AND a.email IS NOT NULL
  AND a.id < b.id;

-- Handle duplicate user phones: Keep only the most recent user for each phone
DELETE FROM "User" a USING "User" b
WHERE a.phone = b.phone
  AND a.phone IS NOT NULL
  AND a.id < b.id;

-- Handle duplicate userId values
DELETE FROM "User" a USING "User" b
WHERE a."userId" = b."userId"
  AND a."userId" IS NOT NULL
  AND a.id < b.id;

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_email_key" ON "User"("organizationId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_phone_key" ON "User"("organizationId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_userId_key" ON "User"("organizationId", "userId");

-- CreateIndex
CREATE INDEX "attendance_breaks_organizationId_idx" ON "attendance_breaks"("organizationId");

-- CreateIndex
CREATE INDEX "attendances_organizationId_idx" ON "attendances"("organizationId");

-- CreateIndex
CREATE INDEX "audit_logs_organizationId_idx" ON "audit_logs"("organizationId");

-- CreateIndex
CREATE INDEX "courier_returns_organizationId_idx" ON "courier_returns"("organizationId");

-- CreateIndex
CREATE INDEX "couriers_organizationId_idx" ON "couriers"("organizationId");

-- CreateIndex
CREATE INDEX "customer_reminders_organizationId_idx" ON "customer_reminders"("organizationId");

-- CreateIndex
CREATE INDEX "notifications_organizationId_idx" ON "notifications"("organizationId");

-- CreateIndex
CREATE INDEX "push_subscriptions_organizationId_idx" ON "push_subscriptions"("organizationId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderGroup" ADD CONSTRAINT "LeaderGroup_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupCustomerAssignment" ADD CONSTRAINT "GroupCustomerAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderBatch" ADD CONSTRAINT "LeaderBatch_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderCustomerAssignment" ADD CONSTRAINT "LeaderCustomerAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentCustomerAssignment" ADD CONSTRAINT "AgentCustomerAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContactLog" ADD CONSTRAINT "ContactLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamTarget" ADD CONSTRAINT "TeamTarget_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_breaks" ADD CONSTRAINT "attendance_breaks_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complain" ADD CONSTRAINT "Complain_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couriers" ADD CONSTRAINT "couriers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courier_returns" ADD CONSTRAINT "courier_returns_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_invitations" ADD CONSTRAINT "organization_invitations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Package" ADD CONSTRAINT "Package_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_reminders" ADD CONSTRAINT "customer_reminders_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Role" ADD CONSTRAINT "Role_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
