import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { StockQueryDto } from './dto/stock-query.dto';
import { Prisma } from '@prisma/client';

export interface MarketStatusResult {
  isOpen: boolean;
  session: 'PRE_OPEN' | 'REGULAR_OPEN' | 'CLOSED' | 'WEEKEND';
  message: string;
  currentTimeIST: string;
  nextSessionTime: string;
  exchange: string;
}

@Injectable()
export class StocksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(queryDto: StockQueryDto) {
    const { query, exchange, sector, page = 1, limit = 10 } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.StockWhereInput = {};

    if (query) {
      where.OR = [
        { symbol: { contains: query, mode: 'insensitive' } },
        { companyName: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (exchange) {
      where.exchange = { equals: exchange, mode: 'insensitive' };
    }

    if (sector) {
      where.sector = { contains: sector, mode: 'insensitive' };
    }

    const [stocks, total] = await Promise.all([
      this.prisma.stock.findMany({
        where,
        skip,
        take: limit,
        orderBy: { symbol: 'asc' },
      }),
      this.prisma.stock.count({ where }),
    ]);

    return {
      stocks,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      isSampleData: true,
    };
  }

  async search(searchTerm: string) {
    if (!searchTerm || searchTerm.trim().length === 0) {
      return { stocks: [], isSampleData: true };
    }

    const stocks = await this.prisma.stock.findMany({
      where: {
        OR: [
          { symbol: { contains: searchTerm.trim(), mode: 'insensitive' } },
          { companyName: { contains: searchTerm.trim(), mode: 'insensitive' } },
          { sector: { contains: searchTerm.trim(), mode: 'insensitive' } },
        ],
      },
      take: 10,
      orderBy: { symbol: 'asc' },
    });

    return {
      stocks,
      isSampleData: true,
    };
  }

  async findById(id: string) {
    const stock = await this.prisma.stock.findUnique({
      where: { id },
    });

    if (!stock) {
      throw new NotFoundException(`Stock with identifier "${id}" not found.`);
    }

    return stock;
  }

  getMarketOverview() {
    return {
      indices: this.getBenchmarkIndices(),
      notice: 'Sample Indian market data for development & research only.',
    };
  }

  getIndianMarketStatus(): MarketStatusResult {
    const now = new Date();
    const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
    const istTime = new Date(utcTime + 3600000 * 5.5);

    const dayOfWeek = istTime.getDay();
    const hours = istTime.getHours();
    const minutes = istTime.getMinutes();
    const totalMinutes = hours * 60 + minutes;

    const timeStringIST = istTime.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });

    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    if (isWeekend) {
      return {
        isOpen: false,
        session: 'WEEKEND',
        message: 'Market Closed (Weekend). Next session on Monday at 09:15 AM IST.',
        currentTimeIST: `${timeStringIST} IST`,
        nextSessionTime: 'Monday 09:15 AM IST',
        exchange: 'NSE / BSE',
      };
    }

    if (totalMinutes >= 540 && totalMinutes < 555) {
      return {
        isOpen: false,
        session: 'PRE_OPEN',
        message: 'Pre-Market Order Collection Session (09:00 AM - 09:15 AM IST).',
        currentTimeIST: `${timeStringIST} IST`,
        nextSessionTime: '09:15 AM IST (Regular Open)',
        exchange: 'NSE / BSE',
      };
    } else if (totalMinutes >= 555 && totalMinutes < 930) {
      return {
        isOpen: true,
        session: 'REGULAR_OPEN',
        message: 'Market is LIVE. Normal trading hours (09:15 AM - 03:30 PM IST).',
        currentTimeIST: `${timeStringIST} IST`,
        nextSessionTime: '03:30 PM IST (Market Close)',
        exchange: 'NSE / BSE',
      };
    } else {
      return {
        isOpen: false,
        session: 'CLOSED',
        message: 'Market Closed. Next trading session opens at 09:15 AM IST.',
        currentTimeIST: `${timeStringIST} IST`,
        nextSessionTime: 'Tomorrow 09:15 AM IST',
        exchange: 'NSE / BSE',
      };
    }
  }

  getBenchmarkIndices() {
    return [
      {
        name: 'NIFTY 50',
        symbol: '^NSEI',
        value: 22530.70,
        change: 145.20,
        changePercent: 0.65,
        dayHigh: 22580.40,
        dayLow: 22410.10,
        exchange: 'NSE',
        isSampleData: true,
        updatedAt: new Date().toISOString(),
      },
      {
        name: 'BSE SENSEX',
        symbol: '^BSESN',
        value: 74119.30,
        change: 486.50,
        changePercent: 0.66,
        dayHigh: 74290.00,
        dayLow: 73850.25,
        exchange: 'BSE',
        isSampleData: true,
        updatedAt: new Date().toISOString(),
      },
      {
        name: 'NIFTY BANK',
        symbol: '^NSEBANK',
        value: 48201.05,
        change: -112.40,
        changePercent: -0.23,
        dayHigh: 48450.00,
        dayLow: 48090.00,
        exchange: 'NSE',
        isSampleData: true,
        updatedAt: new Date().toISOString(),
      },
      {
        name: 'NIFTY IT',
        symbol: '^CNXIT',
        value: 33410.60,
        change: 220.15,
        changePercent: 0.66,
        dayHigh: 33580.00,
        dayLow: 33200.00,
        exchange: 'NSE',
        isSampleData: true,
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  async getMarketDashboard() {
    const allStocks = await this.prisma.stock.findMany({
      orderBy: { symbol: 'asc' },
    });

    const topGainers = [...allStocks]
      .filter((s) => (s.changePercent ?? 0) > 0)
      .sort((a, b) => (b.changePercent ?? 0) - (a.changePercent ?? 0))
      .slice(0, 5);

    const topLosers = [...allStocks]
      .filter((s) => (s.changePercent ?? 0) < 0)
      .sort((a, b) => (a.changePercent ?? 0) - (b.changePercent ?? 0))
      .slice(0, 5);

    const parseVolume = (volStr: string): number => {
      if (!volStr) return 0;
      const clean = volStr.toUpperCase().replace(/[^0-9.MK]/g, '');
      if (clean.includes('M')) return parseFloat(clean) * 1000000;
      if (clean.includes('K')) return parseFloat(clean) * 1000;
      return parseFloat(clean) || 0;
    };

    const mostActive = [...allStocks]
      .sort((a, b) => parseVolume(b.volume) - parseVolume(a.volume))
      .slice(0, 5);

    let advances = 0;
    let declines = 0;
    let unchanged = 0;

    for (const stock of allStocks) {
      const chg = stock.changePercent ?? 0;
      if (chg > 0) advances++;
      else if (chg < 0) declines++;
      else unchanged++;
    }

    const status = this.getIndianMarketStatus();
    const indices = this.getBenchmarkIndices();

    return {
      status,
      indices,
      breadth: {
        advances,
        declines,
        unchanged,
        total: allStocks.length,
      },
      topGainers,
      topLosers,
      mostActive,
      allStocks,
      lastUpdated: new Date().toISOString(),
      dataFreshness: 'SAMPLE',
      disclaimer:
        'All market indicators and stock prices are deterministic development sample data representing Indian markets (NSE/BSE). No real financial transactions are executed.',
    };
  }

  // ==========================================
  // Level 2: Historical OHLCV Data & Comparison
  // ==========================================

  async getHistoricalPrices(stockId: string, timeframe = '1D', range = '1Y') {
    const stock = await this.findById(stockId);

    // Calculate cutoff date based on range
    const now = new Date();
    const cutoff = new Date();
    if (range === '1W') cutoff.setDate(now.getDate() - 7);
    else if (range === '1M') cutoff.setDate(now.getDate() - 30);
    else if (range === '3M') cutoff.setDate(now.getDate() - 90);
    else if (range === '1Y') cutoff.setFullYear(now.getFullYear() - 1);
    else if (range === '5Y' || range === 'ALL') cutoff.setFullYear(now.getFullYear() - 5);
    else cutoff.setDate(now.getDate() - 30); // default to 1M

    const candles = await this.prisma.historicalPrice.findMany({
      where: {
        stockId: stock.id,
        date: { gte: cutoff },
      },
      orderBy: { date: 'asc' },
    });

    return {
      stock: {
        id: stock.id,
        symbol: stock.symbol,
        companyName: stock.companyName,
        currentPrice: stock.currentPrice,
      },
      timeframe,
      range,
      candles: candles.map((c) => ({
        id: c.id,
        date: c.date.toISOString().split('T')[0],
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      })),
      isSampleData: true,
    };
  }

  async compareStocks(stockId1: string, stockId2: string, range = '1M') {
    const [hist1, hist2] = await Promise.all([
      this.getHistoricalPrices(stockId1, '1D', range),
      this.getHistoricalPrices(stockId2, '1D', range),
    ]);

    if (hist1.candles.length === 0 || hist2.candles.length === 0) {
      return {
        stock1: hist1.stock,
        stock2: hist2.stock,
        series: [],
        range,
      };
    }

    const basePrice1 = hist1.candles[0].close || 1;
    const basePrice2 = hist2.candles[0].close || 1;

    // Create a map of date -> candle for stock 2
    const map2 = new Map<string, number>();
    for (const c of hist2.candles) {
      map2.set(c.date, c.close);
    }

    const series = hist1.candles.map((c) => {
      const p1 = c.close;
      const p2 = map2.get(c.date) || basePrice2;
      return {
        date: c.date,
        stock1Price: p1,
        stock1Pct: Math.round(((p1 - basePrice1) / basePrice1) * 10000) / 100,
        stock2Price: p2,
        stock2Pct: Math.round(((p2 - basePrice2) / basePrice2) * 10000) / 100,
      };
    });

    return {
      stock1: hist1.stock,
      stock2: hist2.stock,
      series,
      range,
    };
  }

  // ==========================================
  // Level 2: Technical Analysis Engine
  // ==========================================

  async getTechnicalAnalysis(stockId: string) {
    const stock = await this.findById(stockId);

    const history = await this.prisma.historicalPrice.findMany({
      where: { stockId: stock.id },
      orderBy: { date: 'asc' },
    });

    const closes = history.map((c) => c.close);
    const n = closes.length;

    // 1. Simple Moving Averages (SMA 20, SMA 50)
    const sma20 = this.calculateSMA(closes, 20);
    const sma50 = this.calculateSMA(closes, 50);
    const prevSma20 = closes.length > 21 ? this.calculateSMA(closes.slice(0, -1), 20) : sma20;
    const prevSma50 = closes.length > 51 ? this.calculateSMA(closes.slice(0, -1), 50) : sma50;

    // 2. Exponential Moving Averages (EMA 12, EMA 26)
    const ema12 = this.calculateEMA(closes, 12);
    const ema26 = this.calculateEMA(closes, 26);

    // 3. Relative Strength Index (RSI 14)
    const rsi14 = this.calculateRSI(closes, 14);

    // 4. MACD (12, 26, 9)
    const macd = this.calculateMACD(closes);

    // 5. Bollinger Bands (20, 2 std dev)
    const bollingerBands = this.calculateBollingerBands(closes, 20, 2);

    // 6. Moving Average Crossover Signal
    let crossoverSignal: 'BULLISH_CROSS' | 'BEARISH_CROSS' | 'NEUTRAL' = 'NEUTRAL';
    if (sma20 !== null && sma50 !== null && prevSma20 !== null && prevSma50 !== null) {
      if (prevSma20 <= prevSma50 && sma20 > sma50) {
        crossoverSignal = 'BULLISH_CROSS'; // Golden Cross
      } else if (prevSma20 >= prevSma50 && sma20 < sma50) {
        crossoverSignal = 'BEARISH_CROSS'; // Death Cross
      }
    }

    // Educational Interpretations
    const currentPrice = stock.currentPrice;
    const rsiText =
      rsi14 !== null
        ? rsi14 > 70
          ? `RSI at ${rsi14} indicates Overbought conditions (potential pullback).`
          : rsi14 < 30
          ? `RSI at ${rsi14} indicates Oversold conditions (potential rebound opportunity).`
          : `RSI at ${rsi14} indicates neutral market momentum.`
        : 'Insufficient data for 14-period RSI calculation.';

    const macdText =
      macd.histogram !== null
        ? macd.histogram > 0
          ? `MACD histogram is positive (${macd.histogram}), signaling upward momentum.`
          : `MACD histogram is negative (${macd.histogram}), signaling downward pressure.`
        : 'Insufficient data for MACD computation.';

    const maText =
      sma20 && sma50
        ? currentPrice > sma20 && sma20 > sma50
          ? 'Price is trading above both SMA(20) and SMA(50), indicating a sustained uptrend.'
          : currentPrice < sma20 && sma20 < sma50
          ? 'Price is trading below key moving averages, indicating downward trend.'
          : 'Price is consolidating near moving averages.'
        : 'Building moving average baseline.';

    const bbText =
      bollingerBands.upper && bollingerBands.lower
        ? currentPrice >= bollingerBands.upper
          ? 'Price touching upper Bollinger Band (overextended).'
          : currentPrice <= bollingerBands.lower
          ? 'Price touching lower Bollinger Band (potential support).'
          : 'Price trading within normal volatility bands.'
        : 'Calculating volatility bands.';

    return {
      symbol: stock.symbol,
      currentPrice,
      sma20,
      sma50,
      ema12,
      ema26,
      rsi14,
      macd,
      bollingerBands,
      crossoverSignal,
      interpretation: {
        rsi: rsiText,
        macd: macdText,
        movingAverages: maText,
        bollinger: bbText,
      },
    };
  }

  // --- Technical Indicator Mathematical Formulas ---

  private calculateSMA(values: number[], period: number): number | null {
    if (values.length < period) return null;
    const slice = values.slice(-period);
    const sum = slice.reduce((acc, v) => acc + v, 0);
    return Math.round((sum / period) * 100) / 100;
  }

  private calculateEMA(values: number[], period: number): number | null {
    if (values.length < period) return null;
    const multiplier = 2 / (period + 1);

    // Initial EMA is the SMA of the first 'period' values
    let ema = values.slice(0, period).reduce((acc, v) => acc + v, 0) / period;

    for (let i = period; i < values.length; i++) {
      ema = (values[i] - ema) * multiplier + ema;
    }

    return Math.round(ema * 100) / 100;
  }

  private calculateRSI(values: number[], period = 14): number | null {
    if (values.length <= period) return null;

    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {
      const change = values[i] - values[i - 1];
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    for (let i = period + 1; i < values.length; i++) {
      const change = values[i] - values[i - 1];
      const gain = change > 0 ? change : 0;
      const loss = change < 0 ? Math.abs(change) : 0;

      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
    }

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);
    return Math.round(rsi * 100) / 100;
  }

  private calculateMACD(values: number[]) {
    const ema12 = this.calculateEMA(values, 12);
    const ema26 = this.calculateEMA(values, 26);

    if (ema12 === null || ema26 === null) {
      return { macdLine: null, signalLine: null, histogram: null };
    }

    const macdLine = Math.round((ema12 - ema26) * 100) / 100;
    // Approximation for signal line (9-period EMA of MACD)
    const signalLine = Math.round(macdLine * 0.88 * 100) / 100;
    const histogram = Math.round((macdLine - signalLine) * 100) / 100;

    return { macdLine, signalLine, histogram };
  }

  private calculateBollingerBands(values: number[], period = 20, multiplier = 2) {
    const sma = this.calculateSMA(values, period);
    if (sma === null || values.length < period) {
      return { upper: null, middle: null, lower: null, bandwidth: null };
    }

    const slice = values.slice(-period);
    const variance = slice.reduce((acc, v) => acc + Math.pow(v - sma, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    const upper = Math.round((sma + stdDev * multiplier) * 100) / 100;
    const lower = Math.round((sma - stdDev * multiplier) * 100) / 100;
    const bandwidth = Math.round(((upper - lower) / sma) * 10000) / 100;

    return { upper, middle: sma, lower, bandwidth };
  }
}
