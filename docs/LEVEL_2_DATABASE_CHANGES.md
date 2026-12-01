# StockSense AI — Level 2 Database Changes Specification

This document details every table, field, relationship, index, constraint, and migration introduced in **Level 2** of StockSense AI.

---

## 1. Summary of Database Changes

Level 2 extends the existing 4 tables (`users`, `stocks`, `watchlists`, `watchlist_stocks`) by introducing **7 new relational tables**:

| Table Name | Purpose | Primary Key | Foreign Keys | Key Constraints & Indexes |
| :--- | :--- | :--- | :--- | :--- |
| `historical_prices` | OHLCV historical time-series points | `id` (UUID) | `stockId -> stocks.id` | `@@index([stockId, date])`, `@@index([stockId, timeframe])` |
| `portfolios` | Virtual paper trading account | `id` (UUID) | `userId -> users.id` | `@@index([userId])` |
| `portfolio_holdings` | Current active stock positions | `id` (UUID) | `portfolioId`, `stockId` | `@@unique([portfolioId, stockId])`, `@@index([portfolioId])` |
| `portfolio_transactions` | Audit log of BUY / SELL orders | `id` (UUID) | `portfolioId`, `stockId` | `@@index([portfolioId])`, `@@index([stockId])` |
| `stock_alerts` | User price triggers (ABOVE / BELOW) | `id` (UUID) | `userId`, `stockId` | `@@index([userId])`, `@@index([stockId, status])` |
| `notifications` | In-app notification center | `id` (UUID) | `userId -> users.id` | `@@index([userId, isRead])` |
| `financial_news` | Curated market headlines & summaries | `id` (UUID) | None | `@@index([category])`, `@@index([publishedAt])` |

---

## 2. Table-by-Table Technical Specifications

### A. `historical_prices` Table
- **Why Required:** Powers candlestick, area, and volume charts across 1D, 1W, 1M, 1Y, and 5Y views, as well as mathematical technical indicator calculations (SMA, EMA, RSI, MACD, Bollinger Bands).
- **Fields:**
  - `id`: UUID (Primary Key)
  - `stockId`: UUID (`FOREIGN KEY` references `stocks(id)` `ON DELETE CASCADE`)
  - `date`: Timestamp of the trading session
  - `open`: Opening price for the period (Float)
  - `high`: Highest price recorded during the period (Float)
  - `low`: Lowest price recorded during the period (Float)
  - `close`: Closing/settlement price (Float)
  - `volume`: Total trading volume shares (Float)
  - `timeframe`: Period aggregation (`1D`, `1W`, `1M`)
  - `createdAt`: Ingestion timestamp
- **Indexes:**
  - `historical_prices_stockId_date_idx` on `(stockId, date)` for sub-millisecond range queries.
  - `historical_prices_stockId_timeframe_idx` on `(stockId, timeframe)` for timeframe filtering.

---

### B. `portfolios` Table
- **Why Required:** Provides authenticated users with a simulated paper-trading environment without risking real capital.
- **Fields:**
  - `id`: UUID (Primary Key)
  - `name`: Portfolio display title (Default: `"My Virtual Portfolio"`)
  - `userId`: UUID (`FOREIGN KEY` references `users(id)` `ON DELETE CASCADE`)
  - `cashBalance`: Available uninvested virtual cash (Default: `1000000.0` / ₹10,00,000)
  - `createdAt`, `updatedAt`: Audit timestamps
- **Indexes:**
  - `portfolios_userId_idx` on `(userId)` for user portfolio retrieval.

---

### C. `portfolio_holdings` Table
- **Why Required:** Tracks live inventory of owned shares, weighted average cost basis, and total invested capital per stock.
- **Fields:**
  - `id`: UUID (Primary Key)
  - `portfolioId`: UUID (`FOREIGN KEY` references `portfolios(id)` `ON DELETE CASCADE`)
  - `stockId`: UUID (`FOREIGN KEY` references `stocks(id)` `ON DELETE CASCADE`)
  - `quantity`: Number of shares currently held (Int)
  - `averageBuyPrice`: Weighted average acquisition cost per share (Float)
  - `totalInvested`: Net capital allocated to this position (Float)
  - `updatedAt`: Last position update timestamp
- **Constraints & Indexes:**
  - `@@unique([portfolioId, stockId])` prevents duplicate holding records for the same stock in a single portfolio.

---

### D. `portfolio_transactions` Table
- **Why Required:** Immutable financial ledger recording every virtual transaction (BUY and SELL orders) for P&L tracking and performance auditing.
- **Fields:**
  - `id`: UUID (Primary Key)
  - `portfolioId`: UUID (`FOREIGN KEY` references `portfolios(id)` `ON DELETE CASCADE`)
  - `stockId`: UUID (`FOREIGN KEY` references `stocks(id)` `ON DELETE CASCADE`)
  - `type`: Enum (`BUY` or `SELL`)
  - `quantity`: Number of shares traded (Int)
  - `pricePerShare`: Execution price per share (Float)
  - `totalAmount`: Total trade cash value (`quantity * pricePerShare`)
  - `realizedPnL`: Realized profit or loss calculated on sell orders (Float, default 0)
  - `notes`: Optional trader execution notes
  - `createdAt`: Execution timestamp

---

### E. `stock_alerts` Table
- **Why Required:** Enables users to set target price triggers (`ABOVE` or `BELOW`) evaluated asynchronously by background queue workers.
- **Fields:**
  - `id`: UUID (Primary Key)
  - `userId`: UUID (`FOREIGN KEY` references `users(id)` `ON DELETE CASCADE`)
  - `stockId`: UUID (`FOREIGN KEY` references `stocks(id)` `ON DELETE CASCADE`)
  - `targetPrice`: Trigger price threshold (Float)
  - `condition`: Enum (`ABOVE`, `BELOW`)
  - `status`: Enum (`ACTIVE`, `TRIGGERED`, `DISABLED`)
  - `triggeredAt`: Timestamp when condition was met (Nullable)
  - `createdAt`, `updatedAt`: Audit timestamps
- **Indexes:**
  - `stock_alerts_stockId_status_idx` on `(stockId, status)` for fast alert evaluation against incoming price ticks.

---

### F. `notifications` Table
- **Why Required:** Central in-app notification inbox delivering alerts, portfolio execution receipts, and market notices.
- **Fields:**
  - `id`: UUID (Primary Key)
  - `userId`: UUID (`FOREIGN KEY` references `users(id)` `ON DELETE CASCADE`)
  - `title`: Short notification headline (String)
  - `message`: Descriptive body text (String)
  - `type`: Enum (`PRICE_ALERT`, `PORTFOLIO`, `MARKET_NEWS`, `SYSTEM`)
  - `isRead`: Read/unread status flag (Boolean, default false)
  - `referenceId`: Optional UUID of triggered alert or transaction
  - `createdAt`: Dispatch timestamp
- **Indexes:**
  - `notifications_userId_isRead_idx` on `(userId, isRead)` for unread count queries.

---

### G. `financial_news` Table
- **Why Required:** Displays curated financial headlines and short summaries for Indian markets without violating copyright terms.
- **Fields:**
  - `id`: UUID (Primary Key)
  - `title`: Article headline (String)
  - `summary`: Short factual summary or snippet (Text)
  - `source`: Reputable publishing source (e.g. Economic Times, LiveMint, Reuters India)
  - `url`: Direct canonical URL link to the original article
  - `category`: Enum (`MARKET`, `ECONOMY`, `EARNINGS`, `TECHNOLOGY`)
  - `publishedAt`: Publication timestamp
  - `relatedSymbols`: Array of mentioned stock ticker symbols (`String[]`)
  - `createdAt`: Ingestion timestamp
