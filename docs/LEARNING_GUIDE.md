# StockSense AI — Comprehensive Full-Stack & Financial Learning Guide (Level 2)

Welcome to the **StockSense AI Level 2 Learning Guide**. This guide is written specifically for beginner full-stack developers and finance enthusiasts to help you understand the architectural patterns, financial mathematics, and background engineering used in this project.

---

## 📑 Table of Contents

1. [Architectural Overview & Monorepo Structure](#1-architectural-overview--monorepo-structure)
2. [Indian Stock Market Mechanics & IST Schedule](#2-indian-stock-market-mechanics--ist-schedule)
3. [Financial Technical Analysis & Indicator Mathematics](#3-financial-technical-analysis--indicator-mathematics)
   - [OHLCV Candlesticks](#ohlcv-candlesticks)
   - [Simple Moving Average (SMA)](#simple-moving-average-sma)
   - [Exponential Moving Average (EMA)](#exponential-moving-average-ema)
   - [Relative Strength Index (RSI)](#relative-strength-index-rsi)
   - [Moving Average Convergence Divergence (MACD)](#moving-average-convergence-divergence-macd)
   - [Bollinger Bands](#bollinger-bands)
   - [Moving Average Crossovers (Golden & Death Cross)](#moving-average-crossovers)
4. [Virtual Portfolio Engine & P&L Mechanics](#4-virtual-portfolio-engine--pl-mechanics)
   - [Weighted Average Buy Price](#weighted-average-buy-price)
   - [Realized vs Unrealized Profit and Loss](#realized-vs-unrealized-profit-and-loss)
   - [Atomic Transactions & Validation](#atomic-transactions--validation)
5. [Background Job Processing: Redis & BullMQ](#5-background-job-processing-redis--bullmq)
   - [Why Asynchronous Queues Are Essential](#why-asynchronous-queues-are-essential)
   - [How BullMQ Communicates with Redis](#how-bullmq-communicates-with-redis)
   - [Graceful Fallback Engineering](#graceful-fallback-engineering)
6. [Real-Time Duplex Communication: WebSockets (Socket.IO)](#6-real-time-duplex-communication-websockets-socketio)
   - [HTTP vs WebSockets](#http-vs-websockets)
   - [Rooms and Targeted Subscriptions](#rooms-and-targeted-subscriptions)
7. [Zero-Cost Development Principles](#7-zero-cost-development-principles)

---

## 1. Architectural Overview & Monorepo Structure

### Why a Monorepo?
In StockSense AI, we maintain both `apps/web` (Next.js) and `apps/api` (NestJS) inside a single repository powered by **npm Workspaces**:
- **Shared Contracts (`packages/shared-types`):** Avoids duplication of interfaces like `Stock`, `HistoricalPrice`, `PortfolioHolding`, and `StockAlert`. When an entity changes in the backend, TypeScript enforces that the frontend updates immediately.
- **Independent Execution:** Each workspace can be built, developed, and tested on its own ports (`3000` for frontend, `8000` for backend).

```text
stocksense-ai/
├── apps/
│   ├── web/        -> Client UI with App Router and client-side state
│   └── api/        -> REST API, Socket.IO Gateway, and BullMQ worker
└── packages/
    └── shared-types/ -> Strongly-typed TypeScript contracts
```

---

## 2. Indian Stock Market Mechanics & IST Schedule

The Indian equity markets (National Stock Exchange - NSE and Bombay Stock Exchange - BSE) follow strict trading sessions governed by Indian Standard Time (IST, UTC+5:30):

| Session | IST Time Window | System Status |
| :--- | :--- | :--- |
| **Pre-Open Session** | 09:00 AM – 09:15 AM IST | `PRE_OPEN` |
| **Regular Market Hours** | 09:15 AM – 03:30 PM IST (Mon–Fri) | `REGULAR_OPEN` |
| **Post-Market Closing** | 03:30 PM – 04:00 PM IST | `POST_MARKET` |
| **Market Closed** | 04:00 PM – 09:00 AM IST & Weekends | `CLOSED` |

### How Our Code Calculates This:
In `apps/api/src/stocks/stocks.service.ts`:
```typescript
const now = new Date();
// Convert server UTC time to IST (UTC + 5 hours 30 minutes)
const istOffset = 5.5 * 60 * 60 * 1000;
const istDate = new Date(now.getTime() + istOffset);
const dayOfWeek = istDate.getUTCDay(); // 0 is Sunday, 6 is Saturday
const totalMinutes = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();

const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
const isOpen = isWeekday && totalMinutes >= 555 && totalMinutes < 930; // 9:15 AM to 3:30 PM
```

---

## 3. Financial Technical Analysis & Indicator Mathematics

### OHLCV Candlesticks
Every trading day produces five core metrics:
- **Open ($O$):** First traded price of the day.
- **High ($H$):** Highest price reached during the day.
- **Low ($L$):** Lowest price reached during the day.
- **Close ($C$):** Final settled price of the day.
- **Volume ($V$):** Total number of shares traded.

If $\text{Close} \ge \text{Open}$, the candle is **Bullish (Green)**. If $\text{Close} < \text{Open}$, the candle is **Bearish (Red)**.

---

### Simple Moving Average (SMA)
The arithmetic mean of closing prices over the past $N$ days:

$$\text{SMA}_N = \frac{\sum_{i=1}^{N} \text{Close}_i}{N}$$

- **SMA(20):** Short-term trend (approximately 1 trading month).
- **SMA(50):** Medium-term trend (approximately 2.5 trading months).

When the current price trades **above** its SMA(20), it indicates short-term bullish momentum.

---

### Exponential Moving Average (EMA)
Unlike SMA, which gives equal weight to all past days, the EMA assigns greater weight to the most recent prices:

$$\alpha = \frac{2}{N + 1}$$

$$\text{EMA}_t = \left(\text{Price}_t \times \alpha\right) + \left(\text{EMA}_{t-1} \times (1 - \alpha)\right)$$

Where $\alpha$ is the weighting multiplier:
- For **EMA(12)**: $\alpha = \frac{2}{13} \approx 0.1538$
- For **EMA(26)**: $\alpha = \frac{2}{27} \approx 0.0741$

---

### Relative Strength Index (RSI)
RSI is an oscillator between 0 and 100 that measures the speed and change of price movements over 14 periods:

1. Calculate price difference for each day: $\Delta = \text{Close}_t - \text{Close}_{t-1}$.
2. If $\Delta > 0$, $\text{Gain} = \Delta$, $\text{Loss} = 0$.
3. If $\Delta < 0$, $\text{Gain} = 0$, $\text{Loss} = |\Delta|$.
4. Calculate initial Average Gain and Average Loss over 14 days.
5. Smooth averages using Wilder's smoothing technique:
   $$\text{AvgGain}_t = \frac{\text{AvgGain}_{t-1} \times 13 + \text{Gain}_t}{14}$$
   $$\text{AvgLoss}_t = \frac{\text{AvgLoss}_{t-1} \times 13 + \text{Loss}_t}{14}$$
6. Compute Relative Strength ($RS$):
   $$RS = \frac{\text{AvgGain}}{\text{AvgLoss}}$$
7. Compute RSI:
   $$\text{RSI} = 100 - \left(\frac{100}{1 + RS}\right)$$

#### Interpretation:
- **RSI > 70:** **Overbought** (price may experience a pullback).
- **RSI < 30:** **Oversold** (price may be undervalued or due for a rebound).
- **30 to 70:** **Neutral Momentum**.

---

### Moving Average Convergence Divergence (MACD)
MACD reveals changes in the strength, direction, momentum, and duration of a trend:

1. **MACD Line:** $\text{EMA}(12) - \text{EMA}(26)$
2. **Signal Line:** $9\text{-day EMA of the MACD Line}$
3. **MACD Histogram:** $\text{MACD Line} - \text{Signal Line}$

When the MACD line crosses **above** the signal line, it produces a bullish signal.

---

### Bollinger Bands
Bollinger Bands consist of three lines plotted around price:
1. **Middle Band:** $\text{SMA}(20)$
2. **Standard Deviation ($\sigma$):** Volatility of the last 20 closing prices:
   $$\sigma = \sqrt{\frac{\sum_{i=1}^{20} (\text{Close}_i - \mu)^2}{20}}$$
3. **Upper Band:** $\text{Middle Band} + 2\sigma$
4. **Lower Band:** $\text{Middle Band} - 2\sigma$

Roughly 95% of price action takes place between the upper and lower bands. When the bands contract tightly ("The Squeeze"), it foreshadows a sharp breakout.

---

### Moving Average Crossovers
- **Golden Cross:** When a shorter-term moving average (e.g. SMA 20 or SMA 50) crosses **above** a longer-term moving average, indicating a major bullish breakout.
- **Death Cross:** When the shorter-term moving average crosses **below** the longer-term moving average, signaling an emerging downtrend.

---

## 4. Virtual Portfolio Engine & P&L Mechanics

### Weighted Average Buy Price
When a user buys stocks at different prices over time, we calculate the weighted average cost basis:

$$\text{AvgPrice}_{\text{new}} = \frac{(Q_{\text{existing}} \times \text{AvgPrice}_{\text{existing}}) + (Q_{\text{new}} \times \text{Price}_{\text{new}})}{Q_{\text{existing}} + Q_{\text{new}}}$$

**Example:**
- Buy 10 shares of RELIANCE at ₹2,800 (Cost = ₹28,000, Avg = ₹2,800).
- Later buy 5 shares of RELIANCE at ₹3,100 (Cost = ₹15,500).
- New Average Price: $\frac{28000 + 15500}{15} = \frac{43500}{15} = ₹2,900$.

---

### Realized vs Unrealized Profit and Loss
- **Unrealized P&L (Paper Return):** The current gain or loss on shares currently held:
  $$\text{Unrealized P&L} = (\text{CurrentPrice} - \text{AvgBuyPrice}) \times Q_{\text{held}}$$
- **Realized P&L (Booked Return):** The profit or loss permanently locked in upon selling shares:
  $$\text{Realized P&L} = (\text{ExecutionPrice} - \text{AvgBuyPrice}) \times Q_{\text{sold}}$$

Selling shares **does not change** the average buy price of remaining shares; it only books realized profit or loss and reduces quantity!

---

## 5. Background Job Processing: Redis & BullMQ

### Why Background Queues?
In high-throughput applications, you cannot run resource-heavy jobs (like evaluating thousands of user price alerts or recalculating market breadth) inside an HTTP request handler because:
1. HTTP requests would time out.
2. The Node.js event loop would be blocked.
3. If an error occurs, the request fails without automatic retries.

### Architecture:
```text
HTTP / Cron Trigger
         │
         ▼
[ BullMQ Queue ] ──> Stores job in Redis (localhost:6379)
         │
         ▼
[ BullMQ Worker ] ──> Picks up job asynchronously
         │
         ▼
[ AlertsService.evaluateActiveAlerts() ]
         │
         ▼
[ Prisma -> PostgreSQL ] + [ Socket.IO Push ]
```

### BullMQ Features Implemented:
- **Concurrency:** Worker runs with concurrency of 2.
- **Exponential Backoff:** If a job fails, it retries with an exponential delay ($1.5s, 3s, 6s$).
- **Clean Fallback:** If Redis is down, `QueueService` catches connection errors and falls back to local evaluation without crashing the server.

---

## 6. Real-Time Duplex Communication: WebSockets (Socket.IO)

### Why WebSockets Instead of HTTP Polling?
With HTTP polling, the client sends a request every 2 seconds. This creates 30 requests/minute per client, wasting bandwidth and server CPU.

With WebSockets:
- A single persistent TCP connection is established.
- The server pushes data to the client the instant an event happens.
- Duplex communication allows the client to subscribe to specific topics.

### Socket Rooms in StockSense AI:
- `stock:RELIANCE`: Connected clients only receive price ticks for RELIANCE.
- `user:<userId>`: Individual user socket room used to push private alert notifications when an alert triggers.

---

## 7. Zero-Cost Development Principles

1. **No External Paid Dependencies:** All calculations and data structures operate locally on PostgreSQL, Redis, and native TypeScript.
2. **Transparent Tagging:** Every endpoint and UI component indicates `isSampleData: true` so users are never misled into thinking simulated paper trades are live broker orders.
3. **Professional Extensibility:** The architecture is designed so that in Level 3 and Level 4, genuine market API adapters (like Kite Connect, Angel One, or NSE Python libraries) can plug into `StocksService` without altering the frontend or database schemas.


---

## 8. Level 3: Advanced Machine Learning & Quantitative Research

### 8.1 Time Series Forecasting & Data Leakage Prevention
In standard machine learning (e.g. image classification or spam detection), training samples are independent and identically distributed (i.i.d.). Data can be randomly shuffled across training and testing splits.

In financial markets, time series exhibit strong **temporal autocorrelation** ($C_t$ depends on $C_{t-1}$). If you randomly shuffle rows:
- The model trains on tomorrow's price to predict today's price.
- The model appears to achieve 99.9% accuracy during backtesting.
- In production, it completely collapses because future data does not exist yet.

**Solution:** Always use **Chronological Splitting**. In StockSense AI, data is strictly sorted ascending by date. The first 80% forms the training window, and the subsequent 20% forms the out-of-sample evaluation window.

---

### 8.2 Ensemble Methods: Bagging vs Boosting

#### 1. Bagging (Bootstrap Aggregation) — Random Forest
- **Mechanism:** Builds $M$ independent decision trees simultaneously using different bootstrap subsets of data and random subsets of features.
- **Aggregation:** Averages predictions across all trees ($\hat{y} = \frac{1}{M} \sum_{m=1}^{M} T_m(x)$).
- **Core Benefit:** Dramatically reduces **variance** without increasing bias. Robust against noisy price spikes.

#### 2. Boosting — XGBoost (Extreme Gradient Boosting)
- **Mechanism:** Builds trees **sequentially**. Each new tree is trained specifically on the residual errors (gradients) of the previous trees.
- **Regularization:** Penalizes model complexity ($\gamma \times \text{Leaves} + \frac{1}{2} \lambda \|w\|^2$).
- **Core Benefit:** Reduces **bias** while controlling variance. Captures subtle non-linear market regimes that simpler models miss.

---

### 8.3 Directional Accuracy vs Rupee Errors
In algorithmic trading:
- If a stock is ₹3,000 and the model predicts ₹3,050 (+1.67%) and it actually closes at ₹3,020 (+0.67%), the error is ₹30, but the directional bet was **CORRECT (UP)**.
- If the model predicts ₹3,010 (+0.33%) and it closes at ₹2,990 (-0.33%), the error is only ₹20, but the directional bet was **WRONG (LOST MONEY)**.

Therefore, StockSense AI computes **Directional Accuracy (Hit Rate %)** alongside MAE and RMSE:
$$\text{Directional Accuracy} = \frac{\text{Sessions with Correct Predicted Direction}}{\text{Total Sessions}} \times 100\%$$

---

### 8.4 FinBERT & Financial NLP
General language models struggle with financial domain jargon. For instance:
- *"Reserve Bank increases repo rate"* $\rightarrow$ General sentiment models often tag "increases" as positive. In equity markets, rate hikes increase borrowing costs and compress valuation multiples (negative).
- *"Company profit dropped by 15%"* $\rightarrow$ General models see "profit" and get confused.

**FinBERT** (`ProsusAI/finbert`) solves this because its transformer layers were pre-trained and fine-tuned specifically on financial corpora (Financial PhraseBank, corporate annual filings, earnings call transcripts).

---

### 8.5 Multi-Factor Factor Modeling
Pioneered by quantitative researchers (Fama-French, Eugene Fama), factor modeling deconstructs investment returns into distinct quantitative drivers:
1. **Technical Momentum Factor ($W_1 = 40\%$):** Trend strength, moving average alignment, and oscillator readings.
2. **Machine Learning Projection Factor ($W_2 = 40\%$):** Forward mathematical expectation of returns.
3. **News Sentiment Factor ($W_3 = 20\%$):** External qualitative sentiment catalyst.

By combining non-correlated factors, the platform produces robust, balanced educational classifications (`BULLISH`, `BEARISH`, `NEUTRAL`) rather than relying on any single indicator.

---

### 8.6 Explainable AI (XAI) & Shapley Values
Derived from cooperative game theory (Lloyd Shapley, 1953), the **Shapley value** calculates the marginal contribution of each player (feature) to the grand coalition (predicted price).

In StockSense AI:
- The base value $\mathbb{E}[y]$ represents the average price expectation.
- Each feature (e.g. `rsi_14`, `sma_20`, `volatility_10d`) pushes the price either up ($+\phi_i$) or down ($-\phi_i$).
- The sum of all contributions plus the base value **exactly equals** the final predicted price.
- This transforms a complex 120-tree XGBoost model into an intuitive, transparent bar chart that anyone can study and understand.
