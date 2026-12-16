-- CreateEnum
CREATE TYPE "RewardType" AS ENUM ('CASHBACK', 'POINTS');

-- AlterTable
ALTER TABLE "PaymentCard" ADD COLUMN     "creditLimit" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "cycleEndDay" INTEGER NOT NULL DEFAULT 31,
ADD COLUMN     "dueDays" INTEGER NOT NULL DEFAULT 20,
ADD COLUMN     "rewardType" "RewardType" NOT NULL DEFAULT 'CASHBACK',
ADD COLUMN     "statementDay" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "CardStatement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "cycleEnd" DATE NOT NULL,
    "paidAt" TIMESTAMP(3),
    "actualAmount" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CardStatement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RewardEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "month" DATE NOT NULL,
    "value" DECIMAL(12,2) NOT NULL,
    "redeemed" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RewardEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CardStatement_userId_cardId_cycleEnd_key" ON "CardStatement"("userId", "cardId", "cycleEnd");

-- CreateIndex
CREATE UNIQUE INDEX "RewardEntry_userId_cardId_month_key" ON "RewardEntry"("userId", "cardId", "month");

-- AddForeignKey
ALTER TABLE "CardStatement" ADD CONSTRAINT "CardStatement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardStatement" ADD CONSTRAINT "CardStatement_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "PaymentCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RewardEntry" ADD CONSTRAINT "RewardEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RewardEntry" ADD CONSTRAINT "RewardEntry_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "PaymentCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "PaymentCard" ("id", "name", "updatedAt") VALUES
  (gen_random_uuid()::text, 'HDFC Pixel Play', CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'SBI Cashback', CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;

UPDATE "PaymentCard" SET "statementDay" = 6, "cycleEndDay" = 5, "dueDays" = 20, "creditLimit" = 176000, "rewardType" = 'POINTS'
WHERE "name" = 'HDFC Pixel Play';

UPDATE "PaymentCard" SET "statementDay" = 12, "cycleEndDay" = 12, "dueDays" = 20, "creditLimit" = 200000, "rewardType" = 'CASHBACK'
WHERE "name" = 'SBI Cashback';
