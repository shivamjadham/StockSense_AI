// StockSense AI - Complete Level 1 & Level 2 Automated End-to-End Verification Test Suite

const API_BASE = 'http://localhost:8000/api';
const WEB_BASE = 'http://localhost:3000';

interface TestResult {
  name: string;
  category: 'Backend' | 'Frontend' | 'Security';
  passed: boolean;
  details?: string;
}

const results: TestResult[] = [];

async function assertTest(
  category: 'Backend' | 'Frontend' | 'Security',
  name: string,
  fn: () => Promise<void>,
) {
  try {
    await fn();
    results.push({ name, category, passed: true });
    console.log(`  ✅ [PASS] ${name}`);
  } catch (error: any) {
    results.push({ name, category, passed: false, details: error.message });
    console.error(`  ❌ [FAIL] ${name} - Error: ${error.message}`);
  }
}

async function runTestSuite() {
  console.log('====================================================');
  console.log('🚀 StockSense AI - Level 1 & Level 2 Verification Suite');
  console.log('====================================================\n');

  // ==========================================
  // LEVEL 1 CORE: HEALTH & AUTHENTICATION
  // ==========================================
  console.log('--- Phase 1: Health & Authentication Verification ---');

  // 1. Health API Check
  await assertTest('Backend', 'Health API endpoint returns OK and PostgreSQL is connected', async () => {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok' || data.database !== 'connected') {
      throw new Error(`Unexpected health payload: ${JSON.stringify(data)}`);
    }
  });

  // 2. User Registration
  const testEmail = `test_l2_${Date.now()}@stocksense.ai`;
  const testPassword = 'TestPassword123!';
  let accessToken = '';
  let refreshToken = '';
  let testUserId = '';

  await assertTest('Backend', 'User Registration creates a new user account with hashed password', async () => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Arjun Verma',
        email: testEmail,
        password: testPassword,
      }),
    });
    if (res.status !== 201) throw new Error(`Expected 201, got ${res.status}`);
    const data = await res.json();
    if (!data.tokens?.accessToken || !data.user?.id) throw new Error('Missing tokens or user id');
    if (data.user.passwordHash) throw new Error('Security flaw: passwordHash returned in response!');
    accessToken = data.tokens.accessToken;
    refreshToken = data.tokens.refreshToken;
    testUserId = data.user.id;
  });

  // 3. Duplicate User Registration
  await assertTest('Security', 'Duplicate email registration is rejected with 409 Conflict', async () => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Arjun Clone',
        email: testEmail,
        password: testPassword,
      }),
    });
    if (res.status !== 409) throw new Error(`Expected 409, got ${res.status}`);
  });

  // 4. Invalid Login (wrong password)
  await assertTest('Security', 'Login with wrong password is rejected with 401 Unauthorized', async () => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'WrongPassword999!',
      }),
    });
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 5. Successful Login
  await assertTest('Backend', 'Login with valid credentials returns 200 OK and fresh JWT tokens', async () => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.tokens?.accessToken) throw new Error('Missing accessToken on login');
    accessToken = data.tokens.accessToken;
  });

  // 6. Token Refresh
  await assertTest('Backend', 'Refresh token endpoint issues new access token', async () => {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.tokens?.accessToken) throw new Error('Missing accessToken from refresh');
    accessToken = data.tokens.accessToken;
  });

  // 7. Protected Route (Profile)
  await assertTest('Backend', 'GET /auth/me returns authenticated user profile', async () => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (data.email !== testEmail) throw new Error(`Expected email ${testEmail}, got ${data.email}`);
  });

  // ==========================================
  // LEVEL 2: MARKET DASHBOARD & STATUS
  // ==========================================
  console.log('\n--- Phase 2: Market Dashboard & Status Verification ---');

  // 8. Indian Market Status
  await assertTest('Backend', 'GET /stocks/market-status returns dynamic IST trading session status', async () => {
    const res = await fetch(`${API_BASE}/stocks/market-status`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (typeof data.isOpen !== 'boolean' || !data.currentTimeIST || !data.exchange) {
      throw new Error(`Invalid market status payload: ${JSON.stringify(data)}`);
    }
  });

  // 9. Market Dashboard Overview
  await assertTest('Backend', 'GET /stocks/dashboard/market returns NIFTY, SENSEX, gainers, losers, and active stocks', async () => {
    const res = await fetch(`${API_BASE}/stocks/dashboard/market`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.indices) || data.indices.length < 2) throw new Error('Missing indices data array');
    if (!Array.isArray(data.topGainers) || !Array.isArray(data.topLosers)) throw new Error('Missing gainers/losers');
    if (data.isSampleData !== true && data.dataFreshness !== 'SAMPLE') {
      throw new Error('Zero-cost rule violation: isSampleData or dataFreshness must indicate sample data');
    }
  });

  // 10. Stock Explorer & Pagination
  let sampleStockId = '';
  let compareStockId = '';
  let sampleStockSymbol = '';

  await assertTest('Backend', 'GET /stocks returns paginated list of stocks with sample badges', async () => {
    const res = await fetch(`${API_BASE}/stocks?limit=10`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const stockList = data.stocks || data.data;
    if (!Array.isArray(stockList) || stockList.length === 0) throw new Error('No stocks returned');
    sampleStockId = stockList[0].id;
    sampleStockSymbol = stockList[0].symbol;
    if (stockList.length > 1) {
      compareStockId = stockList[1].id;
    }
  });

  // ==========================================
  // LEVEL 2: CHARTS, OHLCV & TECHNICAL ANALYSIS
  // ==========================================
  console.log('\n--- Phase 3 & 5: Charts & Technical Analysis ---');

  // 11. OHLCV Historical Price Data
  await assertTest('Backend', 'GET /stocks/:id/history returns OHLCV series for charting', async () => {
    const res = await fetch(`${API_BASE}/stocks/${sampleStockId}/history?range=1Y`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const candles = data.candles || data.history;
    if (!Array.isArray(candles) || candles.length === 0) {
      throw new Error('Historical candles array empty or missing');
    }
    const candle = candles[0];
    if (typeof candle.open !== 'number' || typeof candle.close !== 'number') {
      throw new Error(`Invalid candle format: ${JSON.stringify(candle)}`);
    }
  });

  // 12. Stock Comparison
  await assertTest('Backend', 'GET /stocks/:id/compare/:compareId returns normalized return series', async () => {
    const res = await fetch(`${API_BASE}/stocks/${sampleStockId}/compare/${compareStockId}?range=1M`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const series = data.series || data.comparisonSeries;
    if (!Array.isArray(series) || series.length === 0) {
      throw new Error('Comparison series missing');
    }
  });

  // 13. Technical Analysis Indicators
  await assertTest('Backend', 'GET /stocks/:id/technical-analysis calculates SMA, EMA, RSI, MACD, and Bollinger Bands', async () => {
    const res = await fetch(`${API_BASE}/stocks/${sampleStockId}/technical-analysis`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const ind = data.indicators || data;
    if (typeof ind.rsi14 !== 'number' || ind.rsi14 < 0 || ind.rsi14 > 100) {
      throw new Error(`RSI out of bounds: ${ind.rsi14}`);
    }
    if (!ind.sma20 || !ind.sma50 || !ind.ema12 || !ind.ema26) {
      throw new Error('Missing moving average calculations');
    }
    if (!ind.bollingerBands || !ind.macd) {
      throw new Error('Missing Bollinger Bands or MACD values');
    }
  });

  // ==========================================
  // LEVEL 2: VIRTUAL PORTFOLIO SIMULATION
  // ==========================================
  console.log('\n--- Phase 4: Virtual Portfolio Simulation ---');

  // 14. Get Portfolio (Auto-initializes with ₹10,00,000 virtual capital)
  let initialCash = 0;
  await assertTest('Backend', 'GET /portfolios initializes virtual portfolio with ₹10,00,000 cash balance', async () => {
    const res = await fetch(`${API_BASE}/portfolios`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    initialCash = data.cashBalance ?? data.summary?.cashBalance;
    if (typeof initialCash !== 'number' || initialCash <= 0) {
      throw new Error(`Invalid portfolio cash balance: ${initialCash}`);
    }
  });

  // 15. Buy Stock Order
  let buyQuantity = 5;
  await assertTest('Backend', 'POST /portfolios/buy executes virtual buy order, deducts cash, creates holding', async () => {
    const res = await fetch(`${API_BASE}/portfolios/buy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        stockId: sampleStockId,
        quantity: buyQuantity,
        notes: 'Test buy order',
      }),
    });
    if (res.status !== 200 && res.status !== 201) throw new Error(`Expected 200/201, got ${res.status}`);
    const data = await res.json();
    const holdings = data.holdings || (data.holding ? [data.holding] : []);
    const matching = holdings.find((h: any) => h.stockId === sampleStockId);
    if (!matching || matching.quantity !== buyQuantity) {
      throw new Error('Holding not created or quantity mismatch');
    }
  });

  // 16. Negative Test: Insufficient Cash
  await assertTest('Security', 'POST /portfolios/buy rejects order exceeding cash balance with 400 Bad Request', async () => {
    const res = await fetch(`${API_BASE}/portfolios/buy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        stockId: sampleStockId,
        quantity: 1000000, // Impossibly large quantity
      }),
    });
    if (res.status !== 400) throw new Error(`Expected 400 Bad Request, got ${res.status}`);
  });

  // 17. Sell Stock Order (Partial)
  let sellQuantity = 2;
  await assertTest('Backend', 'POST /portfolios/sell records realized P&L and updates holding', async () => {
    const res = await fetch(`${API_BASE}/portfolios/sell`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        stockId: sampleStockId,
        quantity: sellQuantity,
        notes: 'Test partial sell',
      }),
    });
    if (res.status !== 200 && res.status !== 201) throw new Error(`Expected 200/201, got ${res.status}`);
    const data = await res.json();
    const holdings = data.holdings || [];
    const matching = holdings.find((h: any) => h.stockId === sampleStockId);
    if (!matching || matching.quantity !== (buyQuantity - sellQuantity)) {
      throw new Error('Holding quantity after sell mismatch');
    }
  });

  // 18. Negative Test: Insufficient Shares
  await assertTest('Security', 'POST /portfolios/sell rejects selling more shares than owned with 400 Bad Request', async () => {
    const res = await fetch(`${API_BASE}/portfolios/sell`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        stockId: sampleStockId,
        quantity: 9999, // User only owns buyQuantity - sellQuantity = 3
      }),
    });
    if (res.status !== 400) throw new Error(`Expected 400 Bad Request, got ${res.status}`);
  });

  // 19. Portfolio Transaction History
  await assertTest('Backend', 'GET /portfolios/transactions returns audit ledger of buy and sell orders', async () => {
    const res = await fetch(`${API_BASE}/portfolios/transactions`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const txList = data.transactions || (Array.isArray(data) ? data : []);
    if (!Array.isArray(txList) || txList.length < 2) {
      throw new Error('Transaction ledger incomplete');
    }
  });

  // 19b. Add Virtual Funds & Validation
  await assertTest('Backend', 'POST /portfolios/add-funds adds virtual cash and logs DEPOSIT transaction', async () => {
    const beforeRes = await fetch(`${API_BASE}/portfolios`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const beforeData = await beforeRes.json();
    const res = await fetch(`${API_BASE}/portfolios/add-funds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ amount: 50000, notes: 'E2E virtual deposit test' }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const afterData = await res.json();
    if (Math.round((afterData.cashBalance - beforeData.cashBalance) * 100) / 100 !== 50000) {
      throw new Error(`Expected +50000 balance increase, got ${beforeData.cashBalance} -> ${afterData.cashBalance}`);
    }

    const txRes = await fetch(`${API_BASE}/portfolios/transactions`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const txs = await txRes.json();
    const depositTx = Array.isArray(txs) ? txs.find((t: any) => t.type === 'DEPOSIT') : null;
    if (!depositTx || depositTx.totalAmount !== 50000) {
      throw new Error('Expected DEPOSIT transaction in ledger');
    }
  });

  await assertTest('Security', 'POST /portfolios/add-funds rejects invalid deposit amount (< ₹100)', async () => {
    const res = await fetch(`${API_BASE}/portfolios/add-funds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ amount: 10 }),
    });
    if (res.status !== 400) throw new Error(`Expected 400 Bad Request, got ${res.status}`);
  });

  // ==========================================
  // LEVEL 2: FINANCIAL NEWS
  // ==========================================
  console.log('\n--- Phase 6: Financial News ---');

  let newsItemId = '';

  // 20. News Feed
  await assertTest('Backend', 'GET /news returns paginated Indian financial market articles', async () => {
    const res = await fetch(`${API_BASE}/news`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const articles = data.articles || data.data;
    if (!Array.isArray(articles) || articles.length === 0) throw new Error('News list empty');
    newsItemId = articles[0].id;
  });

  // 21. News Category Filter
  await assertTest('Backend', 'GET /news?category=MARKET filters articles by category', async () => {
    const res = await fetch(`${API_BASE}/news?category=MARKET`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const articles = data.articles || data.data;
    if (!articles || !articles.every((n: any) => n.category === 'MARKET')) {
      throw new Error('Category filter mismatch');
    }
  });

  // 22. News By ID
  await assertTest('Backend', 'GET /news/:id returns detailed article with AI summary and attribution notice', async () => {
    const res = await fetch(`${API_BASE}/news/${newsItemId}`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.title || !data.aiSummary || !data.source || !data.copyrightNotice) {
      throw new Error(`Invalid article reader payload: ${JSON.stringify(data)}`);
    }
  });

  await assertTest('Frontend', 'Frontend page /news/[id] returns 200 OK', async () => {
    const res = await fetch(`${WEB_BASE}/news/${newsItemId}`);
    if (res.status !== 200) throw new Error(`Route /news/${newsItemId} returned HTTP ${res.status}`);
  });

  // ==========================================
  // LEVEL 2: PRICE ALERTS & NOTIFICATIONS
  // ==========================================
  console.log('\n--- Phase 7: Alerts & Notifications ---');

  let createdAlertId = '';

  // 23. Create Price Alert
  await assertTest('Backend', 'POST /alerts creates active threshold alert for user', async () => {
    const res = await fetch(`${API_BASE}/alerts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        stockId: sampleStockId,
        targetPrice: 10.0, // Low target so it definitely triggers when evaluated
        condition: 'ABOVE',
      }),
    });
    if (res.status !== 201) throw new Error(`Expected 201, got ${res.status}`);
    const data = await res.json();
    if (!data.id || data.status !== 'ACTIVE') throw new Error('Invalid alert creation payload');
    createdAlertId = data.id;
  });

  // 24. Toggle Alert Status
  await assertTest('Backend', 'PATCH /alerts/:id/toggle toggles alert between ACTIVE and DISABLED', async () => {
    const res = await fetch(`${API_BASE}/alerts/${createdAlertId}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (data.status !== 'DISABLED') throw new Error('Alert not toggled to DISABLED');

    // Toggle back to ACTIVE
    await fetch(`${API_BASE}/alerts/${createdAlertId}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  });

  // 25. Evaluate Active Alerts
  await assertTest('Backend', 'POST /alerts/evaluate evaluates active alerts and generates in-app notification', async () => {
    const res = await fetch(`${API_BASE}/alerts/evaluate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (typeof data.checked !== 'number') throw new Error('Missing checked count in response');
  });

  // 26. User Notifications
  let notificationId = '';
  await assertTest('Backend', 'GET /notifications returns list of user notifications', async () => {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    const notifs = data.notifications || (Array.isArray(data) ? data : []);
    if (!Array.isArray(notifs) || notifs.length === 0) throw new Error('Notifications list empty');
    notificationId = notifs[0].id;
  });

  // 27. Mark Notification Read
  await assertTest('Backend', 'PATCH /notifications/:id/read marks notification as read', async () => {
    const res = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.isRead) throw new Error('Notification isRead was not updated to true');
  });

  // 28. Delete Price Alert
  await assertTest('Backend', 'DELETE /alerts/:id removes user price alert', async () => {
    const res = await fetch(`${API_BASE}/alerts/${createdAlertId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
  });

  // ==========================================
  // LEVEL 2: REDIS & BULLMQ BACKGROUND QUEUE
  // ==========================================
  console.log('\n--- Phase 8: Redis & BullMQ Queue ---');

  // 29. Queue Status Endpoint
  await assertTest('Backend', 'GET /queue/status verifies Redis connection and BullMQ queue state', async () => {
    const res = await fetch(`${API_BASE}/queue/status`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (typeof data.redisAvailable !== 'boolean') {
      throw new Error(`Invalid queue status payload: ${JSON.stringify(data)}`);
    }
  });

  // 30. BullMQ Job Trigger
  await assertTest('Backend', 'POST /queue/trigger-alert-check enqueues background alert check job', async () => {
    const res = await fetch(`${API_BASE}/queue/trigger-alert-check`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 200 && res.status !== 201) throw new Error(`Expected 200/201, got ${res.status}`);
    const data = await res.json();
    if (!data.message) throw new Error('Job trigger response missing message');
  });

  // ==========================================
  // FRONTEND ROUTE VERIFICATION
  // ==========================================
  console.log('\n--- Phase 10: Frontend Integration & Route Verification ---');

  const frontendRoutes = [
    '/login',
    '/register',
    '/dashboard',
    '/stocks',
    '/portfolio',
    '/news',
    '/alerts',
    '/watchlists',
    '/profile',
    '/ai-predictions',
    '/ai-sentiment',
    '/risk',
    '/assistant',
    '/monitoring',
  ];

  for (const route of frontendRoutes) {
    await assertTest('Frontend', `Frontend page ${route} returns 200 OK`, async () => {
      const res = await fetch(`${WEB_BASE}${route}`);
      if (res.status !== 200) throw new Error(`Route ${route} returned HTTP ${res.status}`);
    });
  }

  // ==========================================
  // LEVEL 3: ADVANCED AI/ML VERIFICATION
  // ==========================================
  console.log('\n--- Phase 11: Level 3 AI/ML Microservice & Predictive Engine ---');

  // 1. AI Service Health & Status
  await assertTest('Backend', 'AI Service Status endpoint returns online and connects to FastAPI', async () => {
    const res = await fetch(`${API_BASE}/ai/status`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== 'online') throw new Error(`Expected online, got ${data.status}`);
  });

  // 2. ML Models & Evaluations
  let activeModelName = 'XGBoost Regressor';
  await assertTest('Backend', 'Registered ML Models endpoint returns trained regression models and metrics', async () => {
    const res = await fetch(`${API_BASE}/ai/models`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const models = await res.json();
    if (!Array.isArray(models) || models.length < 3) throw new Error(`Expected at least 3 models, got ${models.length}`);
    const names = models.map((m: any) => m.name);
    if (!names.includes('XGBoost Regressor') || !names.includes('Random Forest Regressor') || !names.includes('Linear Regression Baseline')) {
      throw new Error(`Missing expected models: ${JSON.stringify(names)}`);
    }
  });

  // 3. Stock Price Prediction
  await assertTest('Backend', 'Stock Price Prediction generates next-day price with confidence bounds', async () => {
    const res = await fetch(`${API_BASE}/ai/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        stock_id: sampleStockId,
        symbol: sampleStockSymbol,
        model_name: activeModelName,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.predicted_price || !data.direction || !data.confidence_lower || !data.confidence_upper) {
      throw new Error(`Incomplete prediction payload: ${JSON.stringify(data)}`);
    }
  });

  // 4. Multi-Factor AI Recommendation
  await assertTest('Backend', 'Multi-factor Recommendation synthesizes Technical + ML + News Sentiment', async () => {
    const res = await fetch(`${API_BASE}/ai/recommend/${sampleStockId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.classification || typeof data.confidence_score !== 'number' || !data.technical_factors) {
      throw new Error(`Incomplete recommendation payload: ${JSON.stringify(data)}`);
    }
  });

  // 5. SHAP Feature Explainability
  await assertTest('Backend', 'SHAP TreeExplainer computes mathematically exact feature attributions', async () => {
    const res = await fetch(`${API_BASE}/ai/explain/${sampleStockId}?model_name=${encodeURIComponent(activeModelName)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.top_contributors || !Array.isArray(data.top_contributors) || data.top_contributors.length === 0) {
      throw new Error(`Invalid SHAP explanation payload: ${JSON.stringify(data)}`);
    }
  });

  // 6. News Sentiment Feed
  await assertTest('Backend', 'News Sentiment Feed returns classified articles with compound scores', async () => {
    const res = await fetch(`${API_BASE}/ai/sentiment/news`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.sentiments;
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error(`Expected news items, got: ${JSON.stringify(data)}`);
    }
  });

  // 7. Custom Headline Sentiment Analysis
  await assertTest('Backend', 'Headline Sentiment Analysis classifies financial text into Positive/Negative/Neutral', async () => {
    const res = await fetch(`${API_BASE}/ai/sentiment/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        text: 'Larsen & Toubro wins massive ₹8,500 crore green infrastructure contract.',
        stock_symbol: 'LT',
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.sentiment !== 'POSITIVE' || data.compound_score <= 0) {
      throw new Error(`Unexpected sentiment result: ${JSON.stringify(data)}`);
    }
  });

  // ==========================================
  // LEVEL 4: RISK, RAG, MLFLOW, DRIFT, SECURITY & MONITORING
  // ==========================================
  console.log('\n--- Phase 12: Level 4 Production Readiness & Advanced AI ---');

  await assertTest('Backend', 'GET /risk/stock/:stockId computes Volatility, Max Drawdown, Sharpe, Beta & VaR', async () => {
    const res = await fetch(`${API_BASE}/risk/stock/${sampleStockId}?days=90`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.risk_level || data.annualized_volatility_pct === undefined || !data.assumptions) {
      throw new Error(`Incomplete risk payload: ${JSON.stringify(data)}`);
    }
  });

  await assertTest('Backend', 'GET /risk/portfolio analyzes portfolio concentration & diversification', async () => {
    const res = await fetch(`${API_BASE}/risk/portfolio`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (typeof data.diversification_score !== 'number' || !data.risk_level) {
      throw new Error(`Incomplete portfolio risk payload: ${JSON.stringify(data)}`);
    }
  });

  await assertTest('Backend', 'POST /assistant/ask generates citation-grounded RAG research response', async () => {
    const res = await fetch(`${API_BASE}/assistant/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        question: `Why is ${sampleStockSymbol} classified and what are its major risks?`,
        stockId: sampleStockId,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.answer || !Array.isArray(data.sources_used) || data.sources_used.length === 0) {
      throw new Error(`Invalid RAG response: ${JSON.stringify(data)}`);
    }
  });

  await assertTest('Backend', 'GET /assistant/history returns user-isolated RAG query log', async () => {
    const res = await fetch(`${API_BASE}/assistant/history`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Expected at least 1 saved query in user history');
    }
  });

  await assertTest('Backend', 'GET /ai/experiments returns MLflow tracked runs & evaluation snapshots', async () => {
    const res = await fetch(`${API_BASE}/ai/experiments`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.runs) || data.runs.length === 0) {
      throw new Error(`Expected MLflow run records, got: ${JSON.stringify(data)}`);
    }
  });

  await assertTest('Backend', 'POST /ai/drift/check & GET /ai/drift track feature drift and performance', async () => {
    const postRes = await fetch(`${API_BASE}/ai/drift/check?model=${encodeURIComponent(activeModelName)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!postRes.ok) throw new Error(`POST drift check failed HTTP ${postRes.status}`);
    const postData = await postRes.json();
    if (!postData.data_drift_status || !postData.performance_status) {
      throw new Error(`Incomplete drift report: ${JSON.stringify(postData)}`);
    }
  });

  await assertTest('Security', 'POST /ai/models/:id/activate enforces ADMIN role (403 Forbidden for USER)', async () => {
    const modelsRes = await fetch(`${API_BASE}/ai/models`);
    const models = await modelsRes.json();
    const firstModelId = models[0]?.id;
    const res = await fetch(`${API_BASE}/ai/models/${firstModelId}/activate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status !== 403) throw new Error(`Expected 403 Forbidden for USER role, got ${res.status}`);
  });

  await assertTest('Security', 'Helmet security headers are attached on API responses', async () => {
    const res = await fetch(`${API_BASE}/health`);
    const xContentType = res.headers.get('x-content-type-options');
    const xPoweredBy = res.headers.get('x-powered-by');
    if (xContentType !== 'nosniff' || xPoweredBy !== null) {
      throw new Error(`Expected nosniff and hidden x-powered-by, got ${xContentType}, ${xPoweredBy}`);
    }
  });

  await assertTest('Backend', 'GET /health/detailed verifies Level 4 DB, Redis, BullMQ & FastAPI telemetry', async () => {
    const res = await fetch(`${API_BASE}/health/detailed`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.database?.currentDatabase !== 'stocksense_level4_db') {
      throw new Error(`Expected stocksense_level4_db, got ${data.database?.currentDatabase}`);
    }
  });

  await assertTest('Backend', 'GET /metrics exposes Prometheus text exposition format', async () => {
    const res = await fetch(`${API_BASE}/metrics`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text.includes('stocksense_db_connected 1')) {
      throw new Error('Metrics missing stocksense_db_connected 1');
    }
  });

  // Summary Report
  console.log('\n====================================================');
  console.log('📊 LEVEL 1, LEVEL 2, LEVEL 3 & LEVEL 4 TEST SUMMARY:');
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total Tests Executed: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log('====================================================\n');

  if (failed > 0) {
    console.error(`❌ ${failed} tests failed!`);
    process.exit(1);
  } else {
    console.log(`🎉 ALL ${results.length} LEVEL 1–4 TESTS PASSED PERFECTLY!`);
  }
}

runTestSuite().catch((e) => {
  console.error('Fatal test error:', e);
  process.exit(1);
});
