import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly aiServiceUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8001';
  }

  // 1. Service Health & Connectivity
  async getAiServiceStatus() {
    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/health`, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) {
        return { status: 'offline', error: `HTTP ${res.status}` };
      }
      const data = await res.json();
      return { status: 'online', service: data };
    } catch (e: any) {
      this.logger.warn(`AI Service connection failed: ${e.message}`);
      return { status: 'offline', message: 'FastAPI AI service is not running or unreachable on port 8001.' };
    }
  }

  // 2. Predict Stock Price
  async predictStock(stockId: string, modelName = 'XGBoost Regressor') {
    const stock = await this.prisma.stock.findUnique({ where: { id: stockId } });
    if (!stock) throw new NotFoundException('Stock not found');

    // Call Python FastAPI service
    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/ai/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stock_id: stock.id,
          symbol: stock.symbol,
          model_name: modelName,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `FastAPI returned HTTP ${res.status}`);
      }

      return res.json();
    } catch (error: any) {
      this.logger.warn(`FastAPI predict call failed (${error.message}). Checking database cache...`);
      // Fallback: check most recent prediction in PostgreSQL
      const cached = await this.prisma.stockPrediction.findFirst({
        where: { stockId },
        orderBy: { createdAt: 'desc' },
        include: { model: true },
      });

      if (cached) {
        return {
          stock_id: stock.id,
          symbol: stock.symbol,
          model_name: cached.model.name,
          model_version: cached.model.version,
          current_price: cached.currentPrice,
          predicted_price: cached.predictedPrice,
          predicted_return_pct: cached.predictedReturn,
          horizon: cached.horizon,
          target_date: cached.targetDate.toISOString().split('T')[0],
          confidence_lower: cached.confidenceLower,
          confidence_upper: cached.confidenceUpper,
          direction: cached.predictedReturn > 0 ? 'UP' : cached.predictedReturn < 0 ? 'DOWN' : 'FLAT',
          features_used: cached.featuresUsed,
          explanation: cached.explanation,
          generated_at: cached.createdAt.toISOString(),
          is_sample_data: true,
        };
      }

      throw new BadRequestException(`AI prediction unavailable: ${error.message}`);
    }
  }

  // 3. AI Multi-Factor Recommendation
  async getRecommendation(stockId: string) {
    const stock = await this.prisma.stock.findUnique({ where: { id: stockId } });
    if (!stock) throw new NotFoundException('Stock not found');

    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/ai/recommend/${stock.id}`, {
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }

      return res.json();
    } catch (error: any) {
      this.logger.warn(`FastAPI recommendation call failed: ${error.message}. Checking database cache...`);
      const cached = await this.prisma.aiRecommendation.findFirst({
        where: { stockId },
        orderBy: { generatedAt: 'desc' },
      });

      if (cached) {
        return {
          stock_id: stock.id,
          symbol: stock.symbol,
          classification: cached.classification,
          confidence_score: cached.confidenceScore,
          summary: cached.summary,
          technical_factors: cached.technicalFactors,
          prediction_factors: cached.predictionFactors,
          sentiment_factors: cached.sentimentFactors,
          risk_level: cached.riskLevel,
          generated_at: cached.generatedAt.toISOString(),
          disclaimer: 'Educational research synthesis. Not financial advice.',
        };
      }

      throw new BadRequestException(`Recommendation engine unavailable: ${error.message}`);
    }
  }

  // 4. SHAP Model Explainability
  async getShapExplanation(stockId: string, model = 'XGBoost Regressor') {
    const stock = await this.prisma.stock.findUnique({ where: { id: stockId } });
    if (!stock) throw new NotFoundException('Stock not found');

    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/ai/explain/${stock.id}?model=${encodeURIComponent(model)}`, {
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }

      return res.json();
    } catch (error: any) {
      this.logger.warn(`FastAPI SHAP call failed: ${error.message}. Checking database cache...`);
      const cached = await this.prisma.shapExplanation.findFirst({
        where: { stockId },
        orderBy: { createdAt: 'desc' },
        include: { model: true },
      });

      if (cached) {
        return {
          stock_id: stock.id,
          symbol: stock.symbol,
          model_name: cached.model.name,
          base_value: cached.baseValue,
          feature_names: cached.featureNames,
          feature_values: cached.featureValues,
          shap_values: cached.shapValues,
          top_contributors: cached.topContributors,
          generated_at: cached.createdAt.toISOString(),
        };
      }

      throw new BadRequestException(`SHAP explanation unavailable: ${error.message}`);
    }
  }

  // 5. News Sentiments List
  async getNewsSentiments(limit = 20) {
    const sentiments = await this.prisma.newsSentiment.findMany({
      take: limit,
      orderBy: { analyzedAt: 'desc' },
      include: {
        news: true,
        stock: true,
      },
    });

    return {
      sentiments,
      total: sentiments.length,
      isSampleData: true,
    };
  }

  // 6. Analyze Single Custom Headline
  async analyzeCustomHeadline(text: string, stockSymbol?: string) {
    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/ai/sentiment/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, stock_symbol: stockSymbol }),
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    } catch (error: any) {
      throw new BadRequestException(`Sentiment analysis failed: ${error.message}`);
    }
  }

  // 7. Trigger Model Training
  async triggerTraining() {
    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/ai/train`, {
        method: 'POST',
        signal: AbortSignal.timeout(60000),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    } catch (error: any) {
      throw new BadRequestException(`Training trigger failed: ${error.message}`);
    }
  }

  // 8. List Registered ML Models & Evaluation Metrics
  async getRegisteredModels() {
    return this.prisma.mlModel.findMany({
      include: {
        evaluations: {
          orderBy: { evaluatedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
