-- AlterEnum
ALTER TYPE "TransactionType" ADD VALUE 'DEPOSIT';

-- DropForeignKey
ALTER TABLE "portfolio_transactions" DROP CONSTRAINT "portfolio_transactions_stockId_fkey";

-- AlterTable
ALTER TABLE "portfolio_transactions" ALTER COLUMN "stockId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "portfolio_transactions" ADD CONSTRAINT "portfolio_transactions_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

