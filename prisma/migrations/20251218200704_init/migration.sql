/*
  Warnings:

  - You are about to drop the column `buyerEmail` on the `KiwifyEvent` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `KiwifyEvent` table. All the data in the column will be lost.
  - You are about to drop the column `eventId` on the `KiwifyEvent` table. All the data in the column will be lost.
  - You are about to drop the column `productId` on the `KiwifyEvent` table. All the data in the column will be lost.
  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `payload` to the `KiwifyEvent` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "KiwifyEvent_eventId_key";

-- AlterTable
ALTER TABLE "KiwifyEvent" DROP COLUMN "buyerEmail",
DROP COLUMN "createdAt",
DROP COLUMN "eventId",
DROP COLUMN "productId",
ADD COLUMN     "externalId" TEXT,
ADD COLUMN     "payload" JSONB NOT NULL,
ADD COLUMN     "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "eventType" DROP NOT NULL;

-- DropTable
DROP TABLE "User";

-- CreateIndex
CREATE INDEX "KiwifyEvent_eventType_idx" ON "KiwifyEvent"("eventType");

-- CreateIndex
CREATE INDEX "KiwifyEvent_externalId_idx" ON "KiwifyEvent"("externalId");
