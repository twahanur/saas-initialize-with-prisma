-- CreateEnum
CREATE TYPE "ComplainStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateTable
CREATE TABLE "Complain" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER,
    "agent_id" INTEGER,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "status" "ComplainStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Complain_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Complain_customer_id_idx" ON "Complain"("customer_id");

-- CreateIndex
CREATE INDEX "Complain_agent_id_idx" ON "Complain"("agent_id");

-- CreateIndex
CREATE INDEX "Complain_status_idx" ON "Complain"("status");

-- AddForeignKey
ALTER TABLE "Complain" ADD CONSTRAINT "Complain_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
