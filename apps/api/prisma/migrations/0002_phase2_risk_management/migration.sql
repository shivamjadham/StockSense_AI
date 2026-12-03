-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'INSUFFICIENT_DATA');

-- CreateTable
CREATE TABLE "risk_analyses" (
    "id" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "calculationPeriodDays" INTEGER NOT NULL,
    "dataPointsUsed" INTEGER NOT NULL,
    "historicalVolatility" DOUBLE PRECISION,
    "annualizedVolatility" DOUBLE PRECISION,
    "maxDrawdown" DOUBLE PRECISION,
    "sharpeRatio" DOUBLE PRECISION,
    "beta" DOUBLE PRECISION,
    "var95" DOUBLE PRECISION,
    "var99" DOUBLE PRECISION,
    "riskLevel" "RiskLevel" NOT NULL DEFAULT 'MEDIUM',
    "benchmarkUsed" TEXT NOT NULL DEFAULT 'Equal-Weighted Sample Market Proxy',
    "assumptions" JSONB,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "risk_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_risk_snapshots" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "concentrationScore" DOUBLE PRECISION NOT NULL,
    "diversificationScore" DOUBLE PRECISION NOT NULL,
    "portfolioVolatility" DOUBLE PRECISION,
    "portfolioVar95" DOUBLE PRECISION,
    "riskLevel" "RiskLevel" NOT NULL DEFAULT 'MEDIUM',
    "allocationBreakdown" JSONB,
    "positionSizingNotes" JSONB,
    "assumptions" JSONB,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portfolio_risk_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "risk_analyses_stockId_calculatedAt_idx" ON "risk_analyses"("stockId", "calculatedAt");

-- CreateIndex
CREATE INDEX "portfolio_risk_snapshots_portfolioId_calculatedAt_idx" ON "portfolio_risk_snapshots"("portfolioId", "calculatedAt");

-- AddForeignKey
ALTER TABLE "risk_analyses" ADD CONSTRAINT "risk_analyses_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_risk_snapshots" ADD CONSTRAINT "portfolio_risk_snapshots_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "portfolios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

