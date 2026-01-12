/*
  Warnings:

  - The values [PICKED_UP,IN_TRANSIT,OUT_FOR_DELIVERY,RETURNED] on the enum `CourierStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CourierStatus_new" AS ENUM ('PENDING', 'DELIVERED', 'PARTIAL_DELIVERED', 'CANCELLED', 'UNKNOWN');
ALTER TABLE "public"."couriers" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "couriers" ALTER COLUMN "status" TYPE "CourierStatus_new" USING ("status"::text::"CourierStatus_new");
ALTER TYPE "CourierStatus" RENAME TO "CourierStatus_old";
ALTER TYPE "CourierStatus_new" RENAME TO "CourierStatus";
DROP TYPE "public"."CourierStatus_old";
ALTER TABLE "couriers" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;
