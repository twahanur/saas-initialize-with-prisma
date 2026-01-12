-- AlterTable
ALTER TABLE "TeamMember" ADD COLUMN     "groupId" INTEGER;

-- CreateTable
CREATE TABLE "LeaderGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "leaderId" INTEGER NOT NULL,
    "groupLeaderId" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LeaderGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupCustomerAssignment" (
    "id" SERIAL NOT NULL,
    "groupId" INTEGER NOT NULL,
    "batchId" INTEGER NOT NULL,
    "customerId" INTEGER NOT NULL,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedBy" INTEGER NOT NULL,
    "lastContactAt" TIMESTAMP(3),

    CONSTRAINT "GroupCustomerAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LeaderGroup_leaderId_idx" ON "LeaderGroup"("leaderId");

-- CreateIndex
CREATE INDEX "LeaderGroup_groupLeaderId_idx" ON "LeaderGroup"("groupLeaderId");

-- CreateIndex
CREATE UNIQUE INDEX "LeaderGroup_leaderId_name_key" ON "LeaderGroup"("leaderId", "name");

-- CreateIndex
CREATE INDEX "GroupCustomerAssignment_groupId_idx" ON "GroupCustomerAssignment"("groupId");

-- CreateIndex
CREATE INDEX "GroupCustomerAssignment_batchId_idx" ON "GroupCustomerAssignment"("batchId");

-- CreateIndex
CREATE UNIQUE INDEX "GroupCustomerAssignment_batchId_customerId_key" ON "GroupCustomerAssignment"("batchId", "customerId");

-- CreateIndex
CREATE INDEX "TeamMember_groupId_idx" ON "TeamMember"("groupId");

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "LeaderGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderGroup" ADD CONSTRAINT "LeaderGroup_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaderGroup" ADD CONSTRAINT "LeaderGroup_groupLeaderId_fkey" FOREIGN KEY ("groupLeaderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupCustomerAssignment" ADD CONSTRAINT "GroupCustomerAssignment_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "LeaderGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupCustomerAssignment" ADD CONSTRAINT "GroupCustomerAssignment_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "LeaderBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupCustomerAssignment" ADD CONSTRAINT "GroupCustomerAssignment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupCustomerAssignment" ADD CONSTRAINT "GroupCustomerAssignment_assignedBy_fkey" FOREIGN KEY ("assignedBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
