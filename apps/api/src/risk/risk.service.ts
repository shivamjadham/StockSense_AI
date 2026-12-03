import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { PortfoliosService } from '../portfolios/portfolios.service';

@Injectable()
export class RiskService {
  private readonly logger = new Logger(RiskService.name);
  private readonly aiServiceUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly portfoliosService: PortfoliosService,
  ) {
    this.aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8001';
  }

  async getStockRisk(stockId: string, days = 90) {
    const stock = await this.prisma.stock.findUnique({ where: { id: stockId } });
    if (!stock) throw new NotFoundException('Stock not found.');

    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/risk/stock/${stockId}?days=${days}`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `FastAPI HTTP ${res.status}`);
      }
      return res.json();
    } catch (error: any) {
      this.logger.warn(`Risk FastAPI call failed (${error.message}). Checking database cache...`);
      const cached = await this.prisma.riskAnalysis.findFirst({
        where: { stockId },
        orderBy: { calculatedAt: 'desc' },
      });
      if (cached) {
        return {
          stock_id: stock.id,
          symbol: stock.symbol,
          company_name: stock.companyName,
          calculation_period_days: cached.calculationPeriodDays,
          data_points_used: cached.dataPointsUsed,
          historical_volatility_daily_pct: cached.historicalVolatility,
          annualized_volatility_pct: cached.annualizedVolatility,
          max_drawdown_pct: cached.maxDrawdown,
          sharpe_ratio: cached.sharpeRatio,
          beta: cached.beta,
          var_95_daily_pct: cached.var95,
          var_99_daily_pct: cached.var99,
          risk_level: cached.riskLevel,
          benchmark_used: cached.benchmarkUsed,
          assumptions: cached.assumptions || {},
          calculated_at: cached.calculatedAt.toISOString(),
          is_sample_data: stock.isSampleData,
          disclaimer: 'Educational research metrics based on historical sample prices (cached). Not financial advice.',
        };
      }
      throw error;
    }
  }

  async getPortfolioRisk(userId: string, days = 90) {
    const portfolio = await this.portfoliosService.getOrCreatePortfolio(userId);
    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/risk/portfolio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portfolio_id: portfolio.id, lookback_days: days }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `FastAPI HTTP ${res.status}`);
      }
      return res.json();
    } catch (error: any) {
      this.logger.warn(`Portfolio risk FastAPI call failed (${error.message}). Checking database cache...`);
      const cached = await this.prisma.portfolioRiskSnapshot.findFirst({
        where: { portfolioId: portfolio.id },
        orderBy: { calculatedAt: 'desc' },
      });
      if (cached) {
        return {
          portfolio_id: portfolio.id,
          total_value: portfolio.totalPortfolioValue ?? portfolio.cashBalance,
          invested_value: portfolio.totalCurrentValue ?? 0,
          cash_balance: portfolio.cashBalance,
          concentration_score: cached.concentrationScore,
          diversification_score: cached.diversificationScore,
          portfolio_volatility_pct: cached.portfolioVolatility,
          portfolio_var_95_pct: cached.portfolioVar95,
          portfolio_var_95_inr: null,
          risk_level: cached.riskLevel,
          allocation_breakdown: cached.allocationBreakdown || [],
          sector_exposure: {},
          position_sizing_notes: cached.positionSizingNotes || [],
          assumptions: cached.assumptions || {},
          calculated_at: cached.calculatedAt.toISOString(),
          disclaimer: 'Educational portfolio risk estimation (cached). Not investment advice.',
        };
      }
      throw error;
    }
  }
}
