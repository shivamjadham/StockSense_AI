# StockSense AI — API & WebSocket Documentation (Level 2)

**Base HTTP URL:** `http://localhost:8000/api`  
**Interactive Swagger UI:** `http://localhost:8000/api/docs`  
**WebSocket Server URL:** `ws://localhost:8000` (Socket.IO client)

---

## 1. Authentication Endpoints

### `POST /api/auth/register`
Creates a new user account with bcrypt password hashing and returns JWT tokens.
- **Body:** `{ "fullName": "string", "email": "string", "password": "string" }`
- **Response:** `201 Created` (`{ user: SafeUser, tokens: { accessToken, refreshToken } }`)

### `POST /api/auth/login`
Authenticates credentials and returns JWT tokens.
- **Body:** `{ "email": "string", "password": "string" }`
- **Response:** `200 OK` (`{ user: SafeUser, tokens: { accessToken, refreshToken } }`)

### `POST /api/auth/refresh`
Issues a new access token using a valid refresh token.
- **Body:** `{ "refreshToken": "string" }`
- **Response:** `200 OK` (`{ tokens: { accessToken, refreshToken } }`)

### `POST /api/auth/logout`
Revokes active refresh token in database.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`

### `GET /api/auth/me`
Retrieves authenticated user profile.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK` (`SafeUser`)

---

## 2. Stock & Market Endpoints

### `GET /api/stocks`
Paginated Indian equities catalog with sector, exchange, and keyword search.
- **Query:** `query`, `exchange`, `sector`, `page` (default 1), `limit` (default 10)
- **Response:** `200 OK` (`{ stocks: Stock[], total, page, limit, totalPages, isSampleData: true }`)

### `GET /api/stocks/:id`
Detailed metrics for a single stock.
- **Response:** `200 OK` (`Stock`)

### `GET /api/stocks/market-status`
Calculates dynamic IST trading session status (09:15 AM - 03:30 PM IST).
- **Response:** `200 OK`
  ```json
  {
    "isOpen": true,
    "session": "REGULAR_OPEN",
    "message": "Market is LIVE. Normal trading hours (09:15 AM - 03:30 PM IST).",
    "currentTimeIST": "12:30:00 pm IST",
    "exchange": "NSE / BSE"
  }
  ```

### `GET /api/stocks/dashboard/market`
Aggregated overview of benchmarks (NIFTY 50, SENSEX, NIFTY BANK, NIFTY IT), market breadth (advances/declines), top gainers, top losers, and most active stocks.
- **Response:** `200 OK` (`{ indices: [], breadth: {}, topGainers: [], topLosers: [], mostActive: [], dataFreshness: "SAMPLE" }`)

### `GET /api/stocks/:id/history`
Historical daily OHLCV candlestick data for charting.
- **Query:** `timeframe` (`1D`, default), `range` (`1M`, `1Y`, default `1Y`)
- **Response:** `200 OK` (`{ stock: {}, timeframe: "1D", range: "1Y", candles: [{ time, open, high, low, close, volume }] }`)

### `GET /api/stocks/:id/compare/:compareId`
Normalized percentage return comparison between two stocks.
- **Query:** `range` (default `1M`)
- **Response:** `200 OK` (`{ stock1: {}, stock2: {}, series: [{ time, stock1Return, stock2Return }] }`)

### `GET /api/stocks/:id/technical-analysis`
Mathematical technical indicators derived from 65+ trading days of historical data.
- **Response:** `200 OK`
  ```json
  {
    "symbol": "RELIANCE",
    "currentPrice": 3007.86,
    "sma20": 2985.4,
    "sma50": 2940.1,
    "ema12": 2995.6,
    "ema26": 2962.3,
    "rsi14": 58.4,
    "macd": { "macd": 33.3, "signal": 28.5, "histogram": 4.8 },
    "bollingerBands": { "upper": 3060.2, "middle": 2985.4, "lower": 2910.6 },
    "crossoverSignal": "GOLDEN_CROSS",
    "interpretation": { "rsiCondition": "NEUTRAL", "trend": "BULLISH" }
  }
  ```

---

## 3. Virtual Portfolio Endpoints

### `GET /api/portfolios`
Retrieves or auto-initializes the authenticated user's virtual investment portfolio.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
  ```json
  {
    "id": "uuid",
    "name": "Main Equity Portfolio",
    "cashBalance": 964823.45,
    "totalInvested": 35176.55,
    "totalCurrentValue": 35176.55,
    "totalUnrealizedPnL": 0.0,
    "totalRealizedPnL": 0.0,
    "totalPortfolioValue": 1000000.0,
    "holdings": [...]
  }
  ```

### `POST /api/portfolios/buy`
Executes a virtual stock purchase order. Validates that `quantity * price <= cashBalance`.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Body:** `{ "stockId": "uuid", "quantity": 5, "notes": "optional string" }`
- **Response:** `200 OK` (Updated portfolio with new holding)
- **Error:** `400 Bad Request` (Insufficient cash balance)

### `POST /api/portfolios/sell`
Executes a virtual stock sell order. Validates that `quantity <= ownedShares`. Books realized P&L.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Body:** `{ "stockId": "uuid", "quantity": 2, "notes": "optional string" }`
- **Response:** `200 OK` (Updated portfolio and booked realized P&L)
- **Error:** `400 Bad Request` (Insufficient shares owned)

### `GET /api/portfolios/transactions`
Retrieves the audit ledger of all virtual BUY and SELL orders for the user.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK` (`{ transactions: [{ id, type, quantity, price, totalAmount, realizedPnl, createdAt, stock: {} }] }`)

---

## 4. Financial News Endpoints

### `GET /api/news`
Retrieves paginated Indian financial market articles with metadata.
- **Query:** `category` (`MARKET`, `ECONOMY`, `EARNINGS`, `TECHNOLOGY`), `search`, `page`, `limit`
- **Response:** `200 OK` (`{ articles: News[], total, page, limit, isSampleData: true }`)

### `GET /api/news/:id`
Retrieves a single news article with publisher details and related stock tickers.
- **Response:** `200 OK` (`NewsItem`)

---

## 5. Price Alerts & Notifications Endpoints

### `GET /api/alerts`
Lists all active, triggered, and disabled price alerts for current user.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK` (`StockAlert[]`)

### `POST /api/alerts`
Creates a new price threshold alert.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Body:** `{ "stockId": "uuid", "targetPrice": 3100.0, "condition": "ABOVE" | "BELOW" }`
- **Response:** `201 Created` (`StockAlert`)

### `PATCH /api/alerts/:id/toggle`
Toggles alert status between `ACTIVE` and `DISABLED`.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK` (`StockAlert`)

### `DELETE /api/alerts/:id`
Deletes a user alert.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`

### `POST /api/alerts/evaluate`
Triggers price alert evaluation against latest market quotes.
- **Response:** `200 OK` (`{ checked: number, triggered: number }`)

### `GET /api/notifications`
Retrieves user in-app notifications and unread count.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Query:** `unreadOnly` (boolean, optional)
- **Response:** `200 OK` (`{ notifications: Notification[], unreadCount: number }`)

### `PATCH /api/notifications/:id/read`
Marks a specific notification as read.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`

### `PATCH /api/notifications/read-all`
Marks all notifications as read for current user.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`

---

## 6. Background Queue Endpoints

### `GET /api/queue/status`
Checks local Redis connection and BullMQ queue state.
- **Response:** `200 OK`
  ```json
  {
    "redisAvailable": true,
    "queueName": "stocksense-market-queue",
    "waiting": 0,
    "active": 0,
    "completed": 12,
    "failed": 0
  }
  ```

### `POST /api/queue/trigger-alert-check`
Enqueues an immediate background alert evaluation job in BullMQ.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK` (`{ message: "Alert evaluation background job dispatched to BullMQ." }`)

---

## 7. Real-Time WebSockets Specification

- **Protocol:** Socket.IO v4 over WebSocket / Polling
- **Endpoint:** `http://localhost:8000`

### Client -> Server Events:
1. `subscribeStock`: Joins stock room for ticker updates.
   - Payload: `{ "symbol": "RELIANCE" }` or `"RELIANCE"`
   - Subscribes client to room `stock:RELIANCE`
2. `unsubscribeStock`: Leaves stock room.
   - Payload: `{ "symbol": "RELIANCE" }`
3. `joinUser`: Joins private notification room.
   - Payload: `{ "userId": "<uuid>" }`
   - Subscribes client to room `user:<uuid>`

### Server -> Client Events:
1. `connectionAck`: Emitted upon successful handshake.
   - Payload: `{ status: "connected", message: "Connected to StockSense AI Market Stream", timestamp: "..." }`
2. `stockPriceUpdate`: Emitted into `stock:<SYMBOL>` when a stock price ticks.
   - Payload: `{ symbol: "RELIANCE", currentPrice: 3007.86, change: 55.46, changePercent: 1.88, timestamp: "..." }`
3. `marketPriceTick`: Broadcast to all connected clients on market price ticks.
4. `notification`: Emitted directly to `user:<userId>` when a price alert triggers.
   - Payload: `{ id: "uuid", title: "Price Alert Triggered: RELIANCE", message: "...", type: "PRICE_ALERT" }`


---

## 9. Level 3: AI & Machine Learning Endpoints

### `GET /api/ai/status`
Checks the operational health and connectivity of the Python FastAPI microservice.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
```json
{
  "status": "online",
  "service": {
    "status": "healthy",
    "service": "StockSense AI - Python ML Service",
    "environment": "development",
    "python_version": "3.12.3",
    "memory": {
      "total_gb": 23.24,
      "available_gb": 13.23,
      "percent_used": 43.1
    }
  }
}
```

### `GET /api/ai/models`
Retrieves all registered ML models with their hyperparameters and latest evaluation metrics.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
```json
[
  {
    "id": "dc7276a3-2477-4674-98d4-decc30fbcc28",
    "name": "XGBoost Regressor",
    "algorithm": "xgboost",
    "version": "1.0.0",
    "evaluations": [
      {
        "mae": 39.58,
        "rmse": 68.36,
        "r2": 0.997,
        "directionalAccuracy": 69.09,
        "datasetSize": 825
      }
    ]
  }
]
```

### `GET /api/ai/predictions/:stockId?model=XGBoost%20Regressor`
Generates or retrieves next trading day closing price prediction with 95% confidence intervals.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
```json
{
  "stock_id": "d6b8a638-d081-4143-8ba1-c8b778dae355",
  "symbol": "RELIANCE",
  "model_name": "XGBoost Regressor",
  "current_price": 2984.50,
  "predicted_price": 3129.67,
  "predicted_return_pct": 4.86,
  "horizon": "ONE_DAY",
  "target_date": "2026-11-30",
  "confidence_lower": 2995.68,
  "confidence_upper": 3263.66,
  "direction": "UP",
  "is_sample_data": true
}
```

### `GET /api/ai/recommendations/:stockId`
Synthesizes Technical Momentum (40%), ML Prediction (40%), and News Sentiment (20%) into an explainable stance.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
```json
{
  "stock_id": "d6b8a638-d081-4143-8ba1-c8b778dae355",
  "symbol": "RELIANCE",
  "classification": "BULLISH",
  "confidence_score": 0.77,
  "summary": "Overall research stance for RELIANCE is BULLISH (Composite Score: +0.54)...",
  "technical_factors": { "rsi_14": 58.2, "macd": 12.4 },
  "prediction_factors": { "predicted_return_pct": 4.86, "ml_score": 1.0 },
  "sentiment_factors": { "sentiment_score": 0.0 }
}
```

### `GET /api/ai/explain/:stockId?model=XGBoost%20Regressor`
Computes SHAP (TreeExplainer) additive feature attributions.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
```json
{
  "stock_id": "d6b8a638-d081-4143-8ba1-c8b778dae355",
  "symbol": "RELIANCE",
  "model_name": "XGBoost Regressor",
  "base_value": 2782.62,
  "top_contributors": [
    { "feature": "sma_20", "value": 2960.4, "shap_value": 185.3, "impact": "POSITIVE" },
    { "feature": "bb_lower", "value": 2890.1, "shap_value": 78.4, "impact": "POSITIVE" }
  ]
}
```

### `GET /api/ai/sentiment/news`
Returns recent financial news headlines annotated with FinBERT sentiment scores.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
```json
{
  "sentiments": [
    {
      "sentiment": "POSITIVE",
      "positiveScore": 0.48,
      "negativeScore": 0.0,
      "compoundScore": 0.48,
      "news": {
        "title": "Auto Sector Q2 Review: Passenger Vehicle Demand Reaches New Highs...",
        "relatedSymbols": ["TATAMOTORS", "MARUTI"]
      }
    }
  ],
  "total": 5
}
```

### `POST /api/ai/sentiment/analyze`
Classifies any custom financial headline in real-time.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Body:** `{ "text": "L&T secures major ₹4500 Cr green hydrogen contract", "stock_symbol": "LT" }`
- **Response:** `200 OK`
```json
{
  "sentiment": "POSITIVE",
  "positive_score": 0.40,
  "negative_score": 0.0,
  "compound_score": 0.40
}
```

### `POST /api/ai/train`
Triggers the multi-model training pipeline across all historical database prices.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Response:** `200 OK`
