-- CreateEnum
CREATE TYPE "ReminderStatus" AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'CUSTOMER_REMINDER';

-- CreateTable
CREATE TABLE "customer_reminders" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "customerId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "remindAt" TIMESTAMP(3) NOT NULL,
    "status" "ReminderStatus" NOT NULL DEFAULT 'PENDING',
    "isNotified" BOOLEAN NOT NULL DEFAULT false,
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_reminders_userId_idx" ON "customer_reminders"("userId");

-- CreateIndex
CREATE INDEX "customer_reminders_customerId_idx" ON "customer_reminders"("customerId");

-- CreateIndex
CREATE INDEX "customer_reminders_remindAt_idx" ON "customer_reminders"("remindAt");

-- CreateIndex
CREATE INDEX "customer_reminders_status_idx" ON "customer_reminders"("status");

-- CreateIndex
CREATE INDEX "customer_reminders_userId_status_remindAt_idx" ON "customer_reminders"("userId", "status", "remindAt");

-- AddForeignKey
ALTER TABLE "customer_reminders" ADD CONSTRAINT "customer_reminders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_reminders" ADD CONSTRAINT "customer_reminders_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
