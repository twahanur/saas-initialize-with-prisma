-- CreateEnum
CREATE TYPE "PathaoStatus" AS ENUM ('PENDING', 'PICKUP_REQUEST_SENT', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED', 'RETURNED', 'PARTIAL_DELIVERED');

-- CreateTable
CREATE TABLE "pathao_couriers" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "consignmentId" TEXT,
    "merchantOrderId" TEXT,
    "storeId" INTEGER,
    "recipientName" TEXT NOT NULL,
    "recipientPhone" TEXT NOT NULL,
    "recipientAddress" TEXT NOT NULL,
    "deliveryType" INTEGER NOT NULL DEFAULT 48,
    "itemType" INTEGER NOT NULL DEFAULT 2,
    "itemQuantity" INTEGER NOT NULL DEFAULT 1,
    "itemWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "itemDescription" TEXT,
    "amountToCollect" DECIMAL(10,2) NOT NULL,
    "specialInstruction" TEXT,
    "status" "PathaoStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pathao_couriers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pathao_tokens" (
    "id" SERIAL NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenType" TEXT NOT NULL DEFAULT 'Bearer',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pathao_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pathao_couriers_orderId_key" ON "pathao_couriers"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "pathao_couriers_consignmentId_key" ON "pathao_couriers"("consignmentId");

-- AddForeignKey
ALTER TABLE "pathao_couriers" ADD CONSTRAINT "pathao_couriers_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
