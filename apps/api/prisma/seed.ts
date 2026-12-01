import {
  PrismaClient,
  Role,
  TransactionType,
  AlertCondition,
  AlertStatus,
  NotificationType,
  NewsCategory,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SAMPLE_STOCKS = [
  {
    symbol: 'RELIANCE',
    companyName: 'Reliance Industries Ltd.',
    exchange: 'NSE',
    sector: 'Energy & Petrochemicals',
    description: 'Reliance Industries Limited is an Indian multinational conglomerate headquartered in Mumbai. Its businesses include energy, petrochemicals, natural gas, retail, telecommunications, mass media, and textiles.',
    currentPrice: 2984.50,
    dayHigh: 3012.00,
    dayLow: 2965.20,
    change: 32.10,
    changePercent: 1.09,
    marketCap: '₹20.19 Lakh Cr',
    peRatio: 28.4,
    volume: '6.4M',
    isSampleData: true,
  },
  {
    symbol: 'TCS',
    companyName: 'Tata Consultancy Services Ltd.',
    exchange: 'NSE',
    sector: 'Information Technology',
    description: 'Tata Consultancy Services is an Indian multinational information technology services and consulting company headquartered in Mumbai. It is a part of the Tata Group and operates in 150 locations across 46 countries.',
    currentPrice: 3870.00,
    dayHigh: 3910.40,
    dayLow: 3845.00,
    change: -18.50,
    changePercent: -0.48,
    marketCap: '₹14.02 Lakh Cr',
    peRatio: 30.1,
    volume: '2.8M',
    isSampleData: true,
  },
  {
    symbol: 'HDFCBANK',
    companyName: 'HDFC Bank Ltd.',
    exchange: 'NSE',
    sector: 'Banking & Financial Services',
    description: 'HDFC Bank Limited is an Indian banking and financial services company headquartered in Mumbai. It is India’s largest private sector bank by assets and world’s tenth-largest bank by market capitalization.',
    currentPrice: 1530.25,
    dayHigh: 1545.00,
    dayLow: 1520.10,
    change: 14.80,
    changePercent: 0.98,
    marketCap: '₹11.65 Lakh Cr',
    peRatio: 18.9,
    volume: '14.2M',
    isSampleData: true,
  },
  {
    symbol: 'INFY',
    companyName: 'Infosys Ltd.',
    exchange: 'NSE',
    sector: 'Information Technology',
    description: 'Infosys Limited is an Indian multinational information technology company that provides business consulting, information technology and outsourcing services.',
    currentPrice: 1465.80,
    dayHigh: 1482.00,
    dayLow: 1450.00,
    change: -7.20,
    changePercent: -0.49,
    marketCap: '₹6.08 Lakh Cr',
    peRatio: 24.3,
    volume: '5.1M',
    isSampleData: true,
  },
  {
    symbol: 'ICICIBANK',
    companyName: 'ICICI Bank Ltd.',
    exchange: 'NSE',
    sector: 'Banking & Financial Services',
    description: 'ICICI Bank Limited is an Indian multinational bank and financial services company headquartered in Mumbai with registered office in Vadodara.',
    currentPrice: 1125.40,
    dayHigh: 1138.00,
    dayLow: 1118.00,
    change: 8.90,
    changePercent: 0.80,
    marketCap: '₹7.92 Lakh Cr',
    peRatio: 17.5,
    volume: '9.8M',
    isSampleData: true,
  },
  {
    symbol: 'HINDUNILVR',
    companyName: 'Hindustan Unilever Ltd.',
    exchange: 'NSE',
    sector: 'Fast-Moving Consumer Goods',
    description: 'Hindustan Unilever Limited is India’s largest fast-moving consumer goods company with a historical presence in India of over 90 years.',
    currentPrice: 2410.00,
    dayHigh: 2435.00,
    dayLow: 2395.00,
    change: 5.60,
    changePercent: 0.23,
    marketCap: '₹5.66 Lakh Cr',
    peRatio: 54.8,
    volume: '1.4M',
    isSampleData: true,
  },
  {
    symbol: 'ITC',
    companyName: 'ITC Ltd.',
    exchange: 'NSE',
    sector: 'FMCG & Conglomerate',
    description: 'ITC Limited is an Indian conglomerate company headquartered in Kolkata. Its diversified business includes FMCG, Hotels, Paperboards & Packaging, Agri Business and IT.',
    currentPrice: 432.10,
    dayHigh: 436.50,
    dayLow: 429.00,
    change: 1.85,
    changePercent: 0.43,
    marketCap: '₹5.39 Lakh Cr',
    peRatio: 26.7,
    volume: '12.0M',
    isSampleData: true,
  },
  {
    symbol: 'SBIN',
    companyName: 'State Bank of India',
    exchange: 'NSE',
    sector: 'Public Sector Banking',
    description: 'State Bank of India is an Indian multinational public sector bank and financial services statutory body headquartered in Mumbai.',
    currentPrice: 830.45,
    dayHigh: 842.00,
    dayLow: 825.10,
    change: 12.30,
    changePercent: 1.50,
    marketCap: '₹7.41 Lakh Cr',
    peRatio: 10.8,
    volume: '16.5M',
    isSampleData: true,
  },
  {
    symbol: 'BHARTIARTL',
    companyName: 'Bharti Airtel Ltd.',
    exchange: 'NSE',
    sector: 'Telecommunications',
    description: 'Bharti Airtel Limited is an Indian multinational telecommunications services company based in New Delhi. It operates in 18 countries across South Asia and Africa.',
    currentPrice: 1375.00,
    dayHigh: 1390.00,
    dayLow: 1362.00,
    change: 22.40,
    changePercent: 1.66,
    marketCap: '₹7.80 Lakh Cr',
    peRatio: 65.2,
    volume: '4.7M',
    isSampleData: true,
  },
  {
    symbol: 'LICI',
    companyName: 'Life Insurance Corporation of India',
    exchange: 'BSE',
    sector: 'Insurance',
    description: 'Life Insurance Corporation of India is an Indian public sector life insurance company and investment corporation headquartered in Mumbai.',
    currentPrice: 1025.60,
    dayHigh: 1040.00,
    dayLow: 1015.00,
    change: -4.30,
    changePercent: -0.42,
    marketCap: '₹6.48 Lakh Cr',
    peRatio: 15.6,
    volume: '2.1M',
    isSampleData: true,
  },
  {
    symbol: 'LT',
    companyName: 'Larsen & Toubro Ltd.',
    exchange: 'NSE',
    sector: 'Infrastructure & Engineering',
    description: 'Larsen & Toubro is an Indian multinational conglomerate engaged in EPC Projects, Hi-Tech Manufacturing and Services across the globe.',
    currentPrice: 3620.00,
    dayHigh: 3660.00,
    dayLow: 3590.00,
    change: 45.00,
    changePercent: 1.26,
    marketCap: '₹4.98 Lakh Cr',
    peRatio: 34.2,
    volume: '2.3M',
    isSampleData: true,
  },
  {
    symbol: 'TATAMOTORS',
    companyName: 'Tata Motors Ltd.',
    exchange: 'NSE',
    sector: 'Automobile',
    description: 'Tata Motors Limited is a leading global automobile manufacturer of cars, utility vehicles, pick-ups, trucks and buses, part of the USD 128 billion Tata group.',
    currentPrice: 960.50,
    dayHigh: 978.00,
    dayLow: 952.00,
    change: 15.20,
    changePercent: 1.61,
    marketCap: '₹3.53 Lakh Cr',
    peRatio: 10.4,
    volume: '11.8M',
    isSampleData: true,
  },
  {
    symbol: 'SUNPHARMA',
    companyName: 'Sun Pharmaceutical Industries Ltd.',
    exchange: 'NSE',
    sector: 'Healthcare & Pharmaceuticals',
    description: 'Sun Pharmaceutical Industries Limited is an Indian multinational pharmaceutical company headquartered in Mumbai, Maharashtra, that manufactures and sells pharmaceutical formulations and active pharmaceutical ingredients.',
    currentPrice: 1520.00,
    dayHigh: 1538.00,
    dayLow: 1505.00,
    change: 9.50,
    changePercent: 0.63,
    marketCap: '₹3.64 Lakh Cr',
    peRatio: 36.1,
    volume: '1.9M',
    isSampleData: true,
  },
  {
    symbol: 'BAJFINANCE',
    companyName: 'Bajaj Finance Ltd.',
    exchange: 'NSE',
    sector: 'Financial Services & NBFC',
    description: 'Bajaj Finance Limited is an Indian non-banking financial company subsidiary of Bajaj Finserv. It deals in consumer finance, SME and commercial lending, and wealth management.',
    currentPrice: 6940.00,
    dayHigh: 7015.00,
    dayLow: 6880.00,
    change: -42.00,
    changePercent: -0.60,
    marketCap: '₹4.30 Lakh Cr',
    peRatio: 29.8,
    volume: '1.1M',
    isSampleData: true,
  },
  {
    symbol: 'MARUTI',
    companyName: 'Maruti Suzuki India Ltd.',
    exchange: 'NSE',
    sector: 'Automobile',
    description: 'Maruti Suzuki India Limited is the leading passenger car manufacturer in India, accounting for more than 40% of the passenger vehicle market.',
    currentPrice: 12450.00,
    dayHigh: 12600.00,
    dayLow: 12380.00,
    change: 110.00,
    changePercent: 0.89,
    marketCap: '₹3.91 Lakh Cr',
    peRatio: 28.7,
    volume: '0.6M',
    isSampleData: true,
  },
];

const SAMPLE_NEWS = [
  {
    title: 'RBI Monetary Policy: Repo Rate Held Steady at 6.5%, Focus on Inflation Trajectory',
    summary: 'The Reserve Bank of India Monetary Policy Committee decided unanimously to keep the policy repo rate unchanged, maintaining economic growth projections while remaining vigilant on food price volatility.',
    source: 'The Economic Times',
    url: 'https://economictimes.indiatimes.com',
    category: NewsCategory.ECONOMY,
    relatedSymbols: ['HDFCBANK', 'ICICIBANK', 'SBIN'],
  },
  {
    title: 'Reliance Retail Expands Omnichannel Presence with New Digital Fulfillment Hubs',
    summary: 'Reliance Retail Ventures announced the commissioning of four advanced automated supply chain hubs to accelerate quick commerce and tier-2 market delivery timelines across Western India.',
    source: 'LiveMint',
    url: 'https://livemint.com',
    category: NewsCategory.MARKET,
    relatedSymbols: ['RELIANCE'],
  },
  {
    title: 'Indian IT Sector Sees Surge in GenAI & Cloud Migration Deals from European Clients',
    summary: 'Tier-1 technology firms including TCS and Infosys report positive pipeline momentum in multi-year enterprise transformation and generative AI integration contracts.',
    source: 'Reuters India',
    url: 'https://reuters.com',
    category: NewsCategory.TECHNOLOGY,
    relatedSymbols: ['TCS', 'INFY'],
  },
  {
    title: 'Auto Sector Q2 Review: Passenger Vehicle Demand Reaches New Highs Ahead of Festive Season',
    summary: 'Maruti Suzuki and Tata Motors register strong double-digit shipment growth driven by compact SUVs and electric vehicle adoption across urban centers.',
    source: 'Business Standard',
    url: 'https://business-standard.com',
    category: NewsCategory.EARNINGS,
    relatedSymbols: ['TATAMOTORS', 'MARUTI'],
  },
  {
    title: 'L&T Secures Major Clean Energy Infrastructure Contract for Green Hydrogen Plant',
    summary: 'Larsen & Toubro hydrocarbon division has been awarded an EPC contract valued at over ₹4,500 crore for green hydrogen production infrastructure.',
    source: 'Financial Express',
    url: 'https://financialexpress.com',
    category: NewsCategory.MARKET,
    relatedSymbols: ['LT'],
  },
];

// Generates 90 days of realistic daily OHLCV candlestick data
function generateHistoricalCandles(basePrice: number, days = 90) {
  const candles: Array<{
    date: Date;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }> = [];

  let currentPrice = basePrice * 0.88; // start roughly 12% lower 90 days ago
  const now = new Date();

  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    // Skip weekends (Saturday=6, Sunday=0)
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    // Small random walk percentage (-1.8% to +2.0%)
    const pctChange = (Math.sin(i * 0.45) * 0.012 + (Math.random() - 0.48) * 0.02);
    const open = Math.round(currentPrice * 100) / 100;
    const close = Math.round(open * (1 + pctChange) * 100) / 100;
    const high = Math.round(Math.max(open, close) * (1 + Math.random() * 0.012) * 100) / 100;
    const low = Math.round(Math.min(open, close) * (1 - Math.random() * 0.012) * 100) / 100;
    const volume = Math.round(500000 + Math.random() * 2500000);

    candles.push({ date, open, high, low, close, volume });
    currentPrice = close;
  }

  // Anchor last candle close to basePrice
  if (candles.length > 0) {
    const last = candles[candles.length - 1];
    last.close = basePrice;
    last.high = Math.max(last.high, basePrice);
    last.low = Math.min(last.low, basePrice);
  }

  return candles;
}

async function main() {
  console.log('🌱 Starting Level 1 & Level 2 database seed for StockSense AI...');

  // 1. Seed Stocks & Historical Prices
  console.log('Seeding sample Indian stocks & historical OHLCV data...');
  for (const stockData of SAMPLE_STOCKS) {
    const stock = await prisma.stock.upsert({
      where: { symbol: stockData.symbol },
      update: stockData,
      create: stockData,
    });

    // Check if historical prices exist for this stock
    const existingCandlesCount = await prisma.historicalPrice.count({
      where: { stockId: stock.id },
    });

    if (existingCandlesCount === 0) {
      const candles = generateHistoricalCandles(stock.currentPrice, 90);
      await prisma.historicalPrice.createMany({
        data: candles.map((c) => ({
          stockId: stock.id,
          date: c.date,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
          timeframe: '1D',
        })),
      });
    }
  }
  console.log(`✅ Seeded ${SAMPLE_STOCKS.length} sample stocks with historical OHLCV data.`);

  // 2. Seed Demo User
  const demoEmail = 'investor@stocksense.ai';
  const hashedPassword = await bcrypt.hash('StockSense@2026', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      fullName: 'Demo Investor',
      role: Role.USER,
    },
    create: {
      fullName: 'Demo Investor',
      email: demoEmail,
      passwordHash: hashedPassword,
      role: Role.USER,
    },
  });
  console.log(`✅ Seeded demo user: ${demoUser.email} (Password: StockSense@2026)`);

  // 3. Seed Default Watchlist for Demo User
  const existingWatchlist = await prisma.watchlist.findFirst({
    where: { userId: demoUser.id, name: 'Tech & Bluechips' },
  });

  if (!existingWatchlist) {
    const watchlist = await prisma.watchlist.create({
      data: {
        name: 'Tech & Bluechips',
        userId: demoUser.id,
      },
    });

    const reliance = await prisma.stock.findUnique({ where: { symbol: 'RELIANCE' } });
    const tcs = await prisma.stock.findUnique({ where: { symbol: 'TCS' } });
    const hdfc = await prisma.stock.findUnique({ where: { symbol: 'HDFCBANK' } });

    if (reliance && tcs && hdfc) {
      await prisma.watchlistStock.createMany({
        data: [
          { watchlistId: watchlist.id, stockId: reliance.id },
          { watchlistId: watchlist.id, stockId: tcs.id },
          { watchlistId: watchlist.id, stockId: hdfc.id },
        ],
        skipDuplicates: true,
      });
      console.log('✅ Seeded default watchlist with sample stocks.');
    }
  }

  // 4. Seed Virtual Portfolio for Demo User
  const existingPortfolio = await prisma.portfolio.findFirst({
    where: { userId: demoUser.id },
  });

  if (!existingPortfolio) {
    const reliance = await prisma.stock.findUnique({ where: { symbol: 'RELIANCE' } });
    const tcs = await prisma.stock.findUnique({ where: { symbol: 'TCS' } });

    // Initial cash ₹10,00,000 minus sample purchases
    const portfolio = await prisma.portfolio.create({
      data: {
        userId: demoUser.id,
        name: 'Main Equity Portfolio',
        cashBalance: 912300.0, // Remaining virtual cash
      },
    });

    if (reliance && tcs) {
      // Add Reliance: 20 shares bought at ₹2,850.00
      await prisma.portfolioHolding.create({
        data: {
          portfolioId: portfolio.id,
          stockId: reliance.id,
          quantity: 20,
          averageBuyPrice: 2850.0,
          totalInvested: 57000.0,
        },
      });

      await prisma.portfolioTransaction.create({
        data: {
          portfolioId: portfolio.id,
          stockId: reliance.id,
          type: TransactionType.BUY,
          quantity: 20,
          pricePerShare: 2850.0,
          totalAmount: 57000.0,
          notes: 'Initial long position in Energy & Petrochemicals leader.',
        },
      });

      // Add TCS: 8 shares bought at ₹3,837.50
      await prisma.portfolioHolding.create({
        data: {
          portfolioId: portfolio.id,
          stockId: tcs.id,
          quantity: 8,
          averageBuyPrice: 3837.50,
          totalInvested: 30700.0,
        },
      });

      await prisma.portfolioTransaction.create({
        data: {
          portfolioId: portfolio.id,
          stockId: tcs.id,
          type: TransactionType.BUY,
          quantity: 8,
          pricePerShare: 3837.50,
          totalAmount: 30700.0,
          notes: 'Bluechip IT allocation for steady dividend & buyback returns.',
        },
      });
      console.log('✅ Seeded demo virtual portfolio with initial holdings & transaction ledger.');
    }
  }

  // 5. Seed Stock Price Alert for Demo User
  const reliance = await prisma.stock.findUnique({ where: { symbol: 'RELIANCE' } });
  if (reliance) {
    const existingAlert = await prisma.stockAlert.findFirst({
      where: { userId: demoUser.id, stockId: reliance.id },
    });
    if (!existingAlert) {
      await prisma.stockAlert.create({
        data: {
          userId: demoUser.id,
          stockId: reliance.id,
          targetPrice: 3050.0,
          condition: AlertCondition.ABOVE,
          status: AlertStatus.ACTIVE,
        },
      });
      console.log('✅ Seeded target price alert for RELIANCE above ₹3,050.');
    }
  }

  // 6. Seed Sample Notifications
  const existingNotificationsCount = await prisma.notification.count({
    where: { userId: demoUser.id },
  });
  if (existingNotificationsCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: demoUser.id,
          title: 'Welcome to Level 2!',
          message: 'Your virtual portfolio has been activated with ₹10,00,000 in virtual trading capital.',
          type: NotificationType.SYSTEM,
          isRead: false,
        },
        {
          userId: demoUser.id,
          title: 'Order Executed: BUY RELIANCE',
          message: 'Purchased 20 shares of RELIANCE at ₹2,850.00.',
          type: NotificationType.PORTFOLIO,
          isRead: true,
        },
      ],
    });
    console.log('✅ Seeded sample notifications.');
  }

  // 7. Seed Financial News
  const existingNewsCount = await prisma.financialNews.count();
  if (existingNewsCount === 0) {
    for (const news of SAMPLE_NEWS) {
      await prisma.financialNews.create({ data: news });
    }
    console.log(`✅ Seeded ${SAMPLE_NEWS.length} financial news articles.`);
  }

  console.log('🎉 Level 1 & Level 2 database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
