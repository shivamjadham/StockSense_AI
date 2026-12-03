-- CreateTable
CREATE TABLE "rag_documents" (
    "id" TEXT NOT NULL,
    "stockId" TEXT,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "embeddingModel" TEXT NOT NULL DEFAULT 'local-tfidf-lsa-v1',
    "embedding" DOUBLE PRECISION[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rag_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rag_query_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stockId" TEXT,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "sourcesUsed" JSONB NOT NULL,
    "generationMode" TEXT NOT NULL DEFAULT 'RETRIEVAL_SYNTHESIS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rag_query_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rag_documents_stockId_idx" ON "rag_documents"("stockId");

-- CreateIndex
CREATE UNIQUE INDEX "rag_documents_sourceType_sourceId_key" ON "rag_documents"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "rag_query_logs_userId_createdAt_idx" ON "rag_query_logs"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "rag_query_logs_stockId_idx" ON "rag_query_logs"("stockId");

-- AddForeignKey
ALTER TABLE "rag_documents" ADD CONSTRAINT "rag_documents_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rag_query_logs" ADD CONSTRAINT "rag_query_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rag_query_logs" ADD CONSTRAINT "rag_query_logs_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

