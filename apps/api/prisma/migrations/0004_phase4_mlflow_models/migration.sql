-- CreateTable
CREATE TABLE "mlflow_run_records" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "mlflowRunId" TEXT NOT NULL,
    "mlflowExperimentId" TEXT NOT NULL,
    "experimentName" TEXT NOT NULL DEFAULT 'StockSense_AI_Level4',
    "modelVersion" TEXT NOT NULL DEFAULT '1.0.0',
    "artifactUri" TEXT,
    "metricsSnapshot" JSONB NOT NULL,
    "paramsSnapshot" JSONB NOT NULL,
    "isActiveProduction" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mlflow_run_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mlflow_run_records_mlflowRunId_key" ON "mlflow_run_records"("mlflowRunId");

-- CreateIndex
CREATE INDEX "mlflow_run_records_modelId_createdAt_idx" ON "mlflow_run_records"("modelId", "createdAt");

-- AddForeignKey
ALTER TABLE "mlflow_run_records" ADD CONSTRAINT "mlflow_run_records_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "ml_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

