-- CreateTable
CREATE TABLE "model_drift_reports" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "stockId" TEXT,
    "dataDriftScore" DOUBLE PRECISION,
    "dataDriftStatus" TEXT NOT NULL DEFAULT 'INSUFFICIENT_DATA',
    "performanceStatus" TEXT NOT NULL DEFAULT 'INSUFFICIENT_DATA',
    "baselineRmse" DOUBLE PRECISION,
    "recentRmse" DOUBLE PRECISION,
    "predictionMeanShift" DOUBLE PRECISION,
    "matchedActualsCount" INTEGER NOT NULL DEFAULT 0,
    "evaluatedSamples" INTEGER NOT NULL DEFAULT 0,
    "featureDriftDetails" JSONB,
    "summary" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "model_drift_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "model_drift_reports_modelId_checkedAt_idx" ON "model_drift_reports"("modelId", "checkedAt");

-- CreateIndex
CREATE INDEX "model_drift_reports_stockId_idx" ON "model_drift_reports"("stockId");

-- AddForeignKey
ALTER TABLE "model_drift_reports" ADD CONSTRAINT "model_drift_reports_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "ml_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_drift_reports" ADD CONSTRAINT "model_drift_reports_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

