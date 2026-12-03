// ==========================================
// StockSense AI - Shared Types & Interfaces
// ==========================================

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export type SafeUser = Omit<User, 'passwordHash'>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: SafeUser;
  tokens: AuthTokens;
  message?: string;
}

export interface Stock {
  id: string;
  symbol: string;
  companyName: string;
  exchange: 'NSE' | 'BSE' | string;
  sector: string;
  description: string;
  // Sample market metrics for Level 1 & 2 research
  currentPrice?: number;
  change?: number;
  changePercent?: number;
  marketCap?: string;
  peRatio?: number;
  dayHigh?: number;
  dayLow?: number;
  volume?: string;
  isSampleData?: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface HistoricalPricePoint {
  id?: string;
  stockId: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timeframe?: string;
}

export interface StockComparisonSeries {
  date: string;
  stock1Price: number;
  stock1Pct: number;
  stock2Price: number;
  stock2Pct: number;
}

export interface StockComparisonResult {
  stock1: Stock;
  stock2: Stock;
  series: StockComparisonSeries[];
  range: string;
}

export interface StockSearchParams {
  query?: string;
  exchange?: string;
  sector?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedStocksResponse {
  stocks: Stock[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isSampleData: boolean;
}

export interface WatchlistStockItem {
  id: string;
  watchlistId: string;
  stockId: string;
  stock: Stock;
  createdAt: string | Date;
}

export interface Watchlist {
  id: string;
  name: string;
  userId: string;
  stocks: WatchlistStockItem[];
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface MarketIndexOverview {
  name: string;
  symbol: string;
  value: number;
  change: number;
  changePercent: number;
  exchange: string;
  dayHigh?: number;
  dayLow?: number;
  isSampleData: boolean;
  updatedAt: string;
}

export interface MarketStatus {
  isOpen: boolean;
  session: 'PRE_OPEN' | 'REGULAR_OPEN' | 'CLOSED' | 'WEEKEND';
  message: string;
  currentTimeIST: string;
  nextSessionTime: string;
  exchange: string;
}

export interface MarketBreadth {
  advances: number;
  declines: number;
  unchanged: number;
  total: number;
}

export interface MarketDashboardData {
  status: MarketStatus;
  indices: MarketIndexOverview[];
  breadth: MarketBreadth;
  topGainers: Stock[];
  topLosers: Stock[];
  mostActive: Stock[];
  allStocks: Stock[];
  lastUpdated: string;
  dataFreshness: 'SAMPLE' | 'DELAYED' | 'LIVE';
  disclaimer: string;
}

// Portfolio Types
export enum TransactionType {
  BUY = 'BUY',
  SELL = 'SELL',
  DEPOSIT = 'DEPOSIT',
}

export interface PortfolioHolding {
  id: string;
  portfolioId: string;
  stockId: string;
  stock: Stock;
  quantity: number;
  averageBuyPrice: number;
  totalInvested: number;
  currentValue?: number;
  unrealizedPnL?: number;
  unrealizedPnLPct?: number;
  updatedAt: string | Date;
}

export interface PortfolioTransaction {
  id: string;
  portfolioId: string;
  stockId?: string | null;
  stock?: Stock | null;
  type: TransactionType;
  quantity: number;
  pricePerShare: number;
  totalAmount: number;
  realizedPnL: number;
  notes?: string;
  createdAt: string | Date;
}

export interface Portfolio {
  id: string;
  name: string;
  userId: string;
  cashBalance: number;
  holdings: PortfolioHolding[];
  transactions?: PortfolioTransaction[];
  totalInvested?: number;
  totalCurrentValue?: number;
  totalUnrealizedPnL?: number;
  totalRealizedPnL?: number;
  totalPortfolioValue?: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

// Alert & Notification Types
export enum AlertCondition {
  ABOVE = 'ABOVE',
  BELOW = 'BELOW',
}

export enum AlertStatus {
  ACTIVE = 'ACTIVE',
  TRIGGERED = 'TRIGGERED',
  DISABLED = 'DISABLED',
}

export interface StockAlert {
  id: string;
  userId: string;
  stockId: string;
  stock: Stock;
  targetPrice: number;
  condition: AlertCondition;
  status: AlertStatus;
  triggeredAt?: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export enum NotificationType {
  PRICE_ALERT = 'PRICE_ALERT',
  PORTFOLIO = 'PORTFOLIO',
  MARKET_NEWS = 'MARKET_NEWS',
  SYSTEM = 'SYSTEM',
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  referenceId?: string | null;
  createdAt: string | Date;
}

// News Types
export enum NewsCategory {
  MARKET = 'MARKET',
  ECONOMY = 'ECONOMY',
  EARNINGS = 'EARNINGS',
  TECHNOLOGY = 'TECHNOLOGY',
}

export interface FinancialNews {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  category: NewsCategory;
  publishedAt: string | Date;
  relatedSymbols: string[];
  createdAt: string | Date;
}

// Technical Analysis Types
export interface TechnicalIndicators {
  symbol: string;
  currentPrice: number;
  sma20: number | null;
  sma50: number | null;
  ema12: number | null;
  ema26: number | null;
  rsi14: number | null;
  macd: {
    macdLine: number | null;
    signalLine: number | null;
    histogram: number | null;
  };
  bollingerBands: {
    upper: number | null;
    middle: number | null;
    lower: number | null;
    bandwidth: number | null;
  };
  crossoverSignal: 'BULLISH_CROSS' | 'BEARISH_CROSS' | 'NEUTRAL';
  interpretation: {
    rsi: string;
    macd: string;
    movingAverages: string;
    bollinger: string;
  };
}

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'error';
  service: string;
  version: string;
  timestamp: string;
  database: 'connected' | 'disconnected' | 'unknown';
  redis: 'connected' | 'disconnected' | 'disabled';
}

// ==========================================
// LEVEL 3: ADVANCED AI/ML & PREDICTIVE MODELS
// ==========================================

export enum SentimentType {
  POSITIVE = 'POSITIVE',
  NEGATIVE = 'NEGATIVE',
  NEUTRAL = 'NEUTRAL',
}

export enum RecommendationType {
  BULLISH = 'BULLISH',
  BEARISH = 'BEARISH',
  NEUTRAL = 'NEUTRAL',
  INSUFFICIENT_DATA = 'INSUFFICIENT_DATA',
}

export enum PredictionHorizon {
  ONE_DAY = 'ONE_DAY',
  FIVE_DAY = 'FIVE_DAY',
  ONE_MONTH = 'ONE_MONTH',
}

export interface MlModel {
  id: string;
  name: string;
  algorithm: string;
  version: string;
  targetVariable: string;
  description: string;
  artifactPath?: string;
  isActive: boolean;
  metadata?: any;
  createdAt: string | Date;
  updatedAt: string | Date;
  evaluations?: ModelEvaluation[];
}

export interface ModelEvaluation {
  id: string;
  modelId: string;
  horizon: PredictionHorizon;
  mae: number;
  mse: number;
  rmse: number;
  r2: number;
  directionalAccuracy?: number;
  datasetSize: number;
  trainSplitRatio: number;
  evaluatedAt: string | Date;
}

export interface StockPrediction {
  id: string;
  stockId: string;
  stock?: Stock;
  modelId: string;
  model?: MlModel;
  predictedPrice: number;
  currentPrice: number;
  predictedReturn: number;
  horizon: PredictionHorizon;
  targetDate: string | Date;
  confidenceLower?: number;
  confidenceUpper?: number;
  direction?: 'UP' | 'DOWN' | 'FLAT';
  featuresUsed?: Record<string, number>;
  explanation?: string;
  createdAt: string | Date;
}

export interface NewsSentiment {
  id: string;
  newsId: string;
  news?: FinancialNews;
  stockId?: string;
  stock?: Stock;
  sentiment: SentimentType;
  positiveScore: number;
  negativeScore: number;
  neutralScore: number;
  compoundScore: number;
  analyzedAt: string | Date;
}

export interface AiRecommendation {
  id: string;
  stockId: string;
  stock?: Stock;
  classification: RecommendationType;
  confidenceScore: number;
  summary: string;
  technicalFactors?: Record<string, any>;
  predictionFactors?: Record<string, any>;
  sentimentFactors?: Record<string, any>;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | string;
  generatedAt: string | Date;
  disclaimer?: string;
}

export interface ShapContributor {
  feature: string;
  value: number;
  shap_value: number;
  impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
}

export interface ShapExplanation {
  id: string;
  modelId: string;
  stockId?: string;
  stock?: Stock;
  baseValue: number;
  featureNames: string[];
  featureValues: number[];
  shapValues: number[];
  topContributors?: ShapContributor[];
  createdAt: string | Date;
}


// ==========================================
// LEVEL 4: RISK MANAGEMENT, RAG, MLFLOW, DRIFT & MONITORING
// ==========================================

export type RiskTier = 'LOW' | 'MEDIUM' | 'HIGH' | 'INSUFFICIENT_DATA';

export interface StockRiskAnalysis {
  stock_id: string;
  symbol: string;
  company_name?: string;
  calculation_period_days: number;
  data_points_used: number;
  historical_volatility_daily_pct: number | null;
  annualized_volatility_pct: number | null;
  max_drawdown_pct: number | null;
  sharpe_ratio: number | null;
  beta: number | null;
  var_95_daily_pct: number | null;
  var_99_daily_pct: number | null;
  risk_level: RiskTier;
  benchmark_used: string;
  assumptions: Record<string, any>;
  calculated_at: string;
  is_sample_data: boolean;
  disclaimer: string;
}

export interface PortfolioAllocationItem {
  stock_id: string;
  symbol: string;
  sector: string;
  quantity: number;
  market_value: number;
  weight_pct: number;
  annualized_volatility_pct: number | null;
  suggested_max_weight_pct: number;
  position_sizing_note: string;
}

export interface PortfolioRiskAnalysis {
  portfolio_id: string;
  total_value: number;
  invested_value: number;
  cash_balance: number;
  concentration_score: number;
  diversification_score: number;
  portfolio_volatility_pct: number | null;
  portfolio_var_95_pct: number | null;
  portfolio_var_95_inr: number | null;
  risk_level: RiskTier;
  allocation_breakdown: PortfolioAllocationItem[];
  sector_exposure: Record<string, number>;
  position_sizing_notes: string[];
  assumptions: Record<string, any>;
  calculated_at: string;
  disclaimer: string;
}

export interface RagSourceReference {
  source_type: string;
  source_id: string;
  symbol?: string | null;
  title: string;
  snippet: string;
  similarity_score: number;
}

export interface RagAskResponse {
  id?: string;
  question: string;
  answer: string;
  stored_facts: string[];
  model_explanation: string;
  unavailable_information: string[];
  sources_used: RagSourceReference[];
  generation_mode: 'LOCAL_OLLAMA' | 'RETRIEVAL_SYNTHESIS';
  created_at: string;
  disclaimer: string;
}
