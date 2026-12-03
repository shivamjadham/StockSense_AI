-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "AlertCondition" AS ENUM ('ABOVE', 'BELOW');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('ACTIVE', 'TRIGGERED', 'DISABLED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('PRICE_ALERT', 'PORTFOLIO', 'MARKET_NEWS', 'SYSTEM');

-- CreateEnum
CREATE TYPE "NewsCategory" AS ENUM ('MARKET', 'ECONOMY', 'EARNINGS', 'TECHNOLOGY');

-- CreateEnum
CREATE TYPE "SentimentType" AS ENUM ('POSITIVE', 'NEGATIVE', 'NEUTRAL');

-- CreateEnum
CREATE TYPE "RecommendationType" AS ENUM ('BULLISH', 'BEARISH', 'NEUTRAL', 'INSUFFICIENT_DATA');

-- CreateEnum
CREATE TYPE "PredictionHorizon" AS ENUM ('ONE_DAY', 'FIVE_DAY', 'ONE_MONTH');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "refreshToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stocks" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "exchange" TEXT NOT NULL DEFAULT 'NSE',
    "sector" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "currentPrice" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "dayHigh" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "dayLow" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "change" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "changePercent" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "marketCap" TEXT NOT NULL DEFAULT 'N/A',
    "peRatio" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "volume" TEXT NOT NULL DEFAULT 'N/A',
    "isSampleData" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "watchlists" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watchlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "watchlist_stocks" (
    "id" TEXT NOT NULL,
    "watchlistId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watchlist_stocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historical_prices" (
    "id" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "open" DOUBLE PRECISION NOT NULL,
    "high" DOUBLE PRECISION NOT NULL,
    "low" DOUBLE PRECISION NOT NULL,
    "close" DOUBLE PRECISION NOT NULL,
    "volume" DOUBLE PRECISION NOT NULL,
    "timeframe" TEXT NOT NULL DEFAULT '1D',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historical_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolios" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'My Virtual Portfolio',
    "userId" TEXT NOT NULL,
    "cashBalance" DOUBLE PRECISION NOT NULL DEFAULT 1000000.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_holdings" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "averageBuyPrice" DOUBLE PRECISION NOT NULL,
    "totalInvested" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolio_holdings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_transactions" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "pricePerShare" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "realizedPnL" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portfolio_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_alerts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "targetPrice" DOUBLE PRECISION NOT NULL,
    "condition" "AlertCondition" NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'ACTIVE',
    "triggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'PRICE_ALERT',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "referenceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_news" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "category" "NewsCategory" NOT NULL DEFAULT 'MARKET',
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "relatedSymbols" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_news_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ml_models" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "algorithm" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "targetVariable" TEXT NOT NULL DEFAULT 'close_price',
    "description" TEXT NOT NULL,
    "artifactPath" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ml_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_evaluations" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "horizon" "PredictionHorizon" NOT NULL DEFAULT 'ONE_DAY',
    "mae" DOUBLE PRECISION NOT NULL,
    "mse" DOUBLE PRECISION NOT NULL,
    "rmse" DOUBLE PRECISION NOT NULL,
    "r2" DOUBLE PRECISION NOT NULL,
    "directionalAccuracy" DOUBLE PRECISION,
    "datasetSize" INTEGER NOT NULL,
    "trainSplitRatio" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "evaluatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "model_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_predictions" (
    "id" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "predictedPrice" DOUBLE PRECISION NOT NULL,
    "currentPrice" DOUBLE PRECISION NOT NULL,
    "predictedReturn" DOUBLE PRECISION NOT NULL,
    "horizon" "PredictionHorizon" NOT NULL DEFAULT 'ONE_DAY',
    "targetDate" TIMESTAMP(3) NOT NULL,
    "confidenceLower" DOUBLE PRECISION,
    "confidenceUpper" DOUBLE PRECISION,
    "featuresUsed" JSONB,
    "explanation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "news_sentiments" (
    "id" TEXT NOT NULL,
    "newsId" TEXT NOT NULL,
    "stockId" TEXT,
    "sentiment" "SentimentType" NOT NULL,
    "positiveScore" DOUBLE PRECISION NOT NULL,
    "negativeScore" DOUBLE PRECISION NOT NULL,
    "neutralScore" DOUBLE PRECISION NOT NULL,
    "compoundScore" DOUBLE PRECISION NOT NULL,
    "analyzedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_sentiments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_recommendations" (
    "id" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "classification" "RecommendationType" NOT NULL,
    "confidenceScore" DOUBLE PRECISION NOT NULL,
    "summary" TEXT NOT NULL,
    "technicalFactors" JSONB,
    "predictionFactors" JSONB,
    "sentimentFactors" JSONB,
    "riskLevel" TEXT NOT NULL DEFAULT 'MODERATE',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shap_explanations" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "stockId" TEXT,
    "baseValue" DOUBLE PRECISION NOT NULL,
    "featureNames" TEXT[],
    "featureValues" DOUBLE PRECISION[],
    "shapValues" DOUBLE PRECISION[],
    "topContributors" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shap_explanations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "stocks_symbol_key" ON "stocks"("symbol");

-- CreateIndex
CREATE INDEX "stocks_symbol_idx" ON "stocks"("symbol");

-- CreateIndex
CREATE INDEX "stocks_companyName_idx" ON "stocks"("companyName");

-- CreateIndex
CREATE INDEX "stocks_sector_idx" ON "stocks"("sector");

-- CreateIndex
CREATE INDEX "watchlists_userId_idx" ON "watchlists"("userId");

-- CreateIndex
CREATE INDEX "watchlist_stocks_watchlistId_idx" ON "watchlist_stocks"("watchlistId");

-- CreateIndex
CREATE INDEX "watchlist_stocks_stockId_idx" ON "watchlist_stocks"("stockId");

-- CreateIndex
CREATE UNIQUE INDEX "watchlist_stocks_watchlistId_stockId_key" ON "watchlist_stocks"("watchlistId", "stockId");

-- CreateIndex
CREATE INDEX "historical_prices_stockId_date_idx" ON "historical_prices"("stockId", "date");

-- CreateIndex
CREATE INDEX "historical_prices_stockId_timeframe_idx" ON "historical_prices"("stockId", "timeframe");

-- CreateIndex
CREATE INDEX "portfolios_userId_idx" ON "portfolios"("userId");

-- CreateIndex
CREATE INDEX "portfolio_holdings_portfolioId_idx" ON "portfolio_holdings"("portfolioId");

-- CreateIndex
CREATE INDEX "portfolio_holdings_stockId_idx" ON "portfolio_holdings"("stockId");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_holdings_portfolioId_stockId_key" ON "portfolio_holdings"("portfolioId", "stockId");

-- CreateIndex
CREATE INDEX "portfolio_transactions_portfolioId_idx" ON "portfolio_transactions"("portfolioId");

-- CreateIndex
CREATE INDEX "portfolio_transactions_stockId_idx" ON "portfolio_transactions"("stockId");

-- CreateIndex
CREATE INDEX "stock_alerts_userId_idx" ON "stock_alerts"("userId");

-- CreateIndex
CREATE INDEX "stock_alerts_stockId_status_idx" ON "stock_alerts"("stockId", "status");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "financial_news_category_idx" ON "financial_news"("category");

-- CreateIndex
CREATE INDEX "financial_news_publishedAt_idx" ON "financial_news"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ml_models_name_key" ON "ml_models"("name");

-- CreateIndex
CREATE INDEX "model_evaluations_modelId_idx" ON "model_evaluations"("modelId");

-- CreateIndex
CREATE INDEX "stock_predictions_stockId_horizon_idx" ON "stock_predictions"("stockId", "horizon");

-- CreateIndex
CREATE INDEX "stock_predictions_modelId_idx" ON "stock_predictions"("modelId");

-- CreateIndex
CREATE INDEX "stock_predictions_targetDate_idx" ON "stock_predictions"("targetDate");

-- CreateIndex
CREATE INDEX "news_sentiments_newsId_idx" ON "news_sentiments"("newsId");

-- CreateIndex
CREATE INDEX "news_sentiments_stockId_idx" ON "news_sentiments"("stockId");

-- CreateIndex
CREATE INDEX "news_sentiments_sentiment_idx" ON "news_sentiments"("sentiment");

-- CreateIndex
CREATE INDEX "ai_recommendations_stockId_idx" ON "ai_recommendations"("stockId");

-- CreateIndex
CREATE INDEX "ai_recommendations_classification_idx" ON "ai_recommendations"("classification");

-- CreateIndex
CREATE INDEX "shap_explanations_modelId_idx" ON "shap_explanations"("modelId");

-- CreateIndex
CREATE INDEX "shap_explanations_stockId_idx" ON "shap_explanations"("stockId");

-- AddForeignKey
ALTER TABLE "watchlists" ADD CONSTRAINT "watchlists_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watchlist_stocks" ADD CONSTRAINT "watchlist_stocks_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "watchlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watchlist_stocks" ADD CONSTRAINT "watchlist_stocks_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_prices" ADD CONSTRAINT "historical_prices_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolios" ADD CONSTRAINT "portfolios_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_holdings" ADD CONSTRAINT "portfolio_holdings_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "portfolios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_holdings" ADD CONSTRAINT "portfolio_holdings_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_transactions" ADD CONSTRAINT "portfolio_transactions_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "portfolios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_transactions" ADD CONSTRAINT "portfolio_transactions_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_evaluations" ADD CONSTRAINT "model_evaluations_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "ml_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_predictions" ADD CONSTRAINT "stock_predictions_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_predictions" ADD CONSTRAINT "stock_predictions_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "ml_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_sentiments" ADD CONSTRAINT "news_sentiments_newsId_fkey" FOREIGN KEY ("newsId") REFERENCES "financial_news"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_sentiments" ADD CONSTRAINT "news_sentiments_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_recommendations" ADD CONSTRAINT "ai_recommendations_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shap_explanations" ADD CONSTRAINT "shap_explanations_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "ml_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shap_explanations" ADD CONSTRAINT "shap_explanations_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "stocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

