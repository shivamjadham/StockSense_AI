# StockSense AI — Level 2 (Intermediate) Implementation Plan

> **Document Version:** 2.0.0  
> **Target System:** StockSense AI (Level 2: Intermediate Stock Market Research Platform)  
> **Environment:** Ubuntu Linux (Native processes, Zero Docker, Zero Cost, Local PostgreSQL + Local Redis)  
> **Date:** November 2026

---

## 1. Executive Summary & Objective

The objective of **Level 2** is to elevate StockSense AI from a basic stock catalog into a feature-rich, interactive financial research platform for Indian equities (NSE/BSE). 

Level 2 introduces:
1. **Interactive Market Dashboard:** Real-time Indian market status (Open/Closed timer according to IST market hours), Top Gainers, Top Losers, Most Active stocks, and clear data freshness labels (`LIVE`, `DELAYED`, `SAMPLE`).
2. **Interactive Stock Charts & Historical OHLCV:** Candlestick charts, Area charts, and Volume bars across multiple timeframes (1D, 1W, 1M, 1Y, 5Y) with stock comparison capabilities.
3. **Virtual Investment Portfolio:** Simulated paper-trading with virtual cash (e.g. ₹10,00,000 default balance), BUY/SELL transaction engine, average buy price calculation, realized/unrealized P&L, holdings management, and audit history.
4. **Technical Analysis Engine:** Algorithmic calculation of Simple Moving Average (SMA), Exponential Moving Average (EMA), Relative Strength Index (RSI), Moving Average Convergence Divergence (MACD), Bollinger Bands, and Moving Average Crossovers with visual chart overlays and educational explanations.
5. **Financial News Aggregation:** Curated financial news metadata with category filtering, stock tagging, and zero copyright infringement (short metadata and external citations only).
6. **Stock Price Alerts & In-App Notifications:** User-configurable target price triggers (`ABOVE` / `BELOW`), status tracking, and notification bell with unread count.
7. **Redis & BullMQ Background Queue:** Asynchronous job processing for alert condition evaluation, periodic market data ticks, and news synchronization with graceful degradation if Redis is temporarily offline.
8. **WebSockets (Socket.IO):** Authenticated real-time gateway pushing price tick simulations, alert notifications, and market status events.

---

## 2. Existing Level 1 Architecture Audit

### 2.1 Monorepo Workspace Structure
- **Root Workspace:** `package.json` with npm workspaces (`apps/*`, `packages/*`).
- **Frontend (`apps/web`):** Next.js 14 App Router, React 18, TypeScript, Tailwind CSS, Redux Toolkit, React Hook Form, Zod, Lucide React.
- **Backend (`apps/api`):** NestJS 10, TypeScript, Prisma ORM 5, Passport.js with JWT Strategy, bcryptjs, Swagger OpenAPI at `http://localhost:8000/api/docs`.
- **Shared Package (`packages/shared-types`):** Shared TypeScript contracts compiled to `dist/`.
- **Local Database:** PostgreSQL 16 on `localhost:5432` (`stocksense_db`), user `stocksense_user`.

### 2.2 Existing PostgreSQL Tables & Prisma Schema
Level 1 established four core relational models:
1. `User`: `id`, `fullName`, `email` (unique), `passwordHash`, `role` (USER/ADMIN), `refreshToken` (hashed), `createdAt`, `updatedAt`.
2. `Stock`: `id`, `symbol` (unique), `companyName`, `exchange` (NSE/BSE), `sector`, `description`, `currentPrice`, `dayHigh`, `dayLow`, `change`, `changePercent`, `marketCap`, `peRatio`, `volume`, `isSampleData`.
3. `Watchlist`: `id`, `name`, `userId` (FK -> `User.id` on delete cascade).
4. `WatchlistStock`: `id`, `watchlistId`, `stockId`, compound unique constraint `@@unique([watchlistId, stockId])`.

### 2.3 Existing Authentication & Authorization
- **Dual JWT Tokens:** 15-minute access token (`JWT_ACCESS_SECRET`) and 7-day refresh token (`JWT_REFRESH_SECRET`).
- **Security:** Passwords and refresh tokens are salted and hashed with `bcryptjs`.
- **Guards:** `JwtAuthGuard` extracts user claims into the `@CurrentUser()` decorator.
- **Tenant Isolation:** Services verify ownership before returning or mutating resources (e.g. `watchlist.userId === currentUser.userId`).

### 2.4 Existing API Endpoints
- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/stocks`, `GET /api/stocks/search?q=...`, `GET /api/stocks/:id`, `GET /api/stocks/overview/market`
- `GET /api/watchlists`, `POST /api/watchlists`, `GET /api/watchlists/:id`, `POST /api/watchlists/:id/stocks`, `DELETE /api/watchlists/:id/stocks/:stockId`, `DELETE /api/watchlists/:id`

---

## 3. Reusable Components and Services Matrix

To ensure zero regressions and preserve the clean architecture of Level 1:

| Existing Asset | Current Role | Level 2 Plan |
| :--- | :--- | :--- |
| `apps/web/src/components/layout/Sidebar.tsx` | Main navigation bar | **Extend**: Add navigation links for **Portfolio**, **News**, and **Alerts**. |
| `apps/web/src/components/layout/Header.tsx` | Top header bar | **Extend**: Add dynamic **Market Status Pill** (Open/Closed) and **Notification Bell** with unread count badge. |
| `apps/web/src/components/layout/DashboardLayout.tsx` | Authenticated route wrapper | **Reuse as-is**: Wraps all new pages with auth protection and persistent layout. |
| `apps/web/src/lib/api.ts` | Centralized API client | **Extend**: Add typed API methods for Portfolio, Historical Data, Technical Analysis, News, and Alerts. |
| `apps/web/src/lib/slices/authSlice.ts` | Redux auth state | **Reuse as-is**: Preserves current session management and token persistence. |
| `apps/web/src/components/ui/SampleDataBanner.tsx` | Zero-cost compliance banner | **Reuse as-is**: Prominently displayed across all new pages to maintain ethical transparency. |
| `apps/api/src/database/prisma.service.ts` | Database connection singleton | **Reuse as-is**: Automatically binds all new Prisma models. |
| `apps/api/src/common/guards/jwt-auth.guard.ts` | Route security guard | **Reuse as-is**: Protects all new portfolio, alert, and notification endpoints. |
| `apps/api/src/stocks/` module | Stock catalog & basic search | **Extend**: Add methods for Top Gainers, Top Losers, Most Active, and Historical OHLCV fetching. |

---

## 4. Missing Dependencies Analysis

To support Level 2 features without unnecessary bloat, we will add:

### 4.1 Backend (`apps/api`)
1. **Redis & Background Queues:**
   - `ioredis` (v5+): High-performance, robust Redis client for Node.js.
   - `bullmq` (v5+) / `@nestjs/bullmq`: Industry-standard Redis-backed queue system for background jobs (price alerts, data refresh).
2. **WebSockets / Real-Time:**
   - `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io` (v4+): WebSocket gateway for live price simulation and in-app notifications.

### 4.2 Frontend (`apps/web`)
1. **Financial Charts:**
   - `lightweight-charts` (v4+): Open-source high-performance financial charting library by TradingView (candlestick, volume, timeframes).
   - `recharts` (v2+): Declarative React charting library for portfolio asset allocation and historical performance curves.
2. **Real-time Client:**
   - `socket.io-client` (v4+): Real-time WebSocket connection to backend gateway with automatic reconnection.

### 4.3 Shared Types (`packages/shared-types`)
- Extended with TypeScript interfaces for `Portfolio`, `PortfolioHolding`, `PortfolioTransaction`, `HistoricalPrice`, `TechnicalIndicators`, `StockAlert`, `Notification`, and `FinancialNews`.

---

## 5. Database Evolution Plan (Prisma Schema)

Existing tables will **not** be deleted or recreated. We will add 7 new models to `apps/api/prisma/schema.prisma` and execute `prisma db push` (or migration):

```mermaid
erDiagram
    User ||--o{ Watchlist : "owns"
    User ||--o{ Portfolio : "owns"
    User ||--o{ StockAlert : "configures"
    User ||--o{ Notification : "receives"

    Stock ||--o{ WatchlistStock : "catalog"
    Stock ||--o{ HistoricalPrice : "has_history"
    Stock ||--o{ PortfolioHolding : "held_as"
    Stock ||--o{ PortfolioTransaction : "traded_in"
    Stock ||--o{ StockAlert : "alerted_on"

    Portfolio ||--o{ PortfolioHolding : "contains"
    Portfolio ||--o{ PortfolioTransaction : "records"

    FinancialNews }o--o{ Stock : "mentions"
```

### New Models Specification:
1. **`HistoricalPrice`**:
   - `id`, `stockId` (FK -> `Stock.id`), `date` (DateTime), `open` (Float), `high` (Float), `low` (Float), `close` (Float), `volume` (BigInt/Float), `timeframe` (String: `1D`, `1W`, `1M`).
   - Compound index: `@@index([stockId, date])`.
2. **`Portfolio`**:
   - `id`, `name` (Default: "My Virtual Portfolio"), `userId` (FK -> `User.id` unique 1-to-1 or 1-to-many), `cashBalance` (Float, Default: ₹10,00,000.00), `createdAt`, `updatedAt`.
3. **`PortfolioHolding`**:
   - `id`, `portfolioId` (FK -> `Portfolio.id`), `stockId` (FK -> `Stock.id`), `quantity` (Int), `averageBuyPrice` (Float), `totalInvested` (Float), `updatedAt`.
   - Compound unique: `@@unique([portfolioId, stockId])`.
4. **`PortfolioTransaction`**:
   - `id`, `portfolioId` (FK -> `Portfolio.id`), `stockId` (FK -> `Stock.id`), `type` (Enum: `BUY`, `SELL`), `quantity` (Int), `pricePerShare` (Float), `totalAmount` (Float), `realizedPnL` (Float, default 0), `notes` (String?), `createdAt`.
5. **`StockAlert`**:
   - `id`, `userId` (FK -> `User.id`), `stockId` (FK -> `Stock.id`), `targetPrice` (Float), `condition` (Enum: `ABOVE`, `BELOW`), `status` (Enum: `ACTIVE`, `TRIGGERED`, `DISABLED`), `triggeredAt` (DateTime?), `createdAt`, `updatedAt`.
6. **`Notification`**:
   - `id`, `userId` (FK -> `User.id`), `title` (String), `message` (String), `type` (Enum: `PRICE_ALERT`, `PORTFOLIO`, `MARKET_NEWS`, `SYSTEM`), `isRead` (Boolean, default false), `referenceId` (String?), `createdAt`.
7. **`FinancialNews`**:
   - `id`, `title` (String), `summary` (String), `source` (String), `url` (String), `category` (Enum: `MARKET`, `ECONOMY`, `EARNINGS`, `TECHNOLOGY`), `publishedAt` (DateTime), `relatedSymbols` (String[]), `createdAt`.

---

## 6. Implementation Phases Breakdown

### Phase 1: Existing Project Analysis & Plan Approval (Current Phase)
- Inspect Level 1 codebase, database schema, routes, and environment.
- Verify status of local PostgreSQL and Redis.
- Author `docs/LEVEL_2_IMPLEMENTATION_PLAN.md`.
- Present findings and wait for user confirmation.

### Phase 2: Enhanced Market Dashboard
- Extend `StocksService` with `getTopGainers()`, `getTopLosers()`, `getMostActive()`, and `getMarketStatus()`.
- Implement dynamic IST trading hours indicator (9:15 AM - 3:30 PM IST, Monday - Friday).
- Enhance frontend `/dashboard` with interactive tabs (All, NIFTY 50, Gainers, Losers, Most Active) and data freshness tags (`SAMPLE / DELAYED`).

### Phase 3: Stock Charts and Historical OHLCV Data
- Build historical OHLCV data generator & seeder for 15 bluechips across 1 year of daily trading points.
- Create backend endpoints: `GET /api/stocks/:id/history?timeframe=1D|1W|1M|1Y|5Y`.
- Integrate `lightweight-charts` in Next.js (`apps/web/src/components/stocks/StockPriceChart.tsx`) supporting Candlestick, Area, and Volume views with responsive crosshairs.
- Implement stock comparison modal (overlaying percentage performance of two stocks).

### Phase 4: Virtual Portfolio Simulation
- Build `PortfoliosModule` (`portfolios.controller.ts`, `portfolios.service.ts`).
- Endpoints:
  - `GET /api/portfolios` (summary, cash, total invested, current value, total P&L)
  - `POST /api/portfolios/transactions/buy` (validate cash, create/update holding, log transaction)
  - `POST /api/portfolios/transactions/sell` (validate quantity, update holding, calculate realized P&L, credit cash)
  - `GET /api/portfolios/transactions` (paginated audit trail)
- Build Next.js page `/portfolio` with interactive Holdings table, Buy/Sell modal, and performance metrics.

### Phase 5: Technical Analysis Engine
- Build pure TypeScript `TechnicalAnalysisService` with zero external dependency for maximum transparency and educational study:
  - **SMA(n):** Simple moving average of closing prices.
  - **EMA(n):** Exponential moving average applying multiplier `2 / (n + 1)`.
  - **RSI(14):** Relative Strength Index tracking average gains vs losses over 14 periods.
  - **MACD(12, 26, 9):** MACD Line, Signal Line, and Histogram.
  - **Bollinger Bands(20, 2):** Middle SMA band ± 2 standard deviations.
- Endpoint: `GET /api/stocks/:id/technical-analysis?timeframe=...`.
- Add technical analysis dashboard tab in stock detail view with educational explanations for every indicator.

### Phase 6: Financial News Aggregator
- Build `NewsModule` (`news.controller.ts`, `news.service.ts`).
- Curate and seed real-world Indian business news metadata (RBI policy, IT earnings, Banking sector updates, auto sales).
- Endpoints: `GET /api/news` (filter by category, symbol search, pagination) and `GET /api/news/:id`.
- Build Next.js page `/news` and embed related news on individual stock detail pages.

### Phase 7: Stock Alerts and Notifications System
- Build `AlertsModule` and `NotificationsModule`.
- Endpoints:
  - `GET /api/alerts`, `POST /api/alerts`, `PATCH /api/alerts/:id/toggle`, `DELETE /api/alerts/:id`
  - `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- Build Next.js page `/alerts` and in-app Notification Bell dropdown in `Header.tsx`.

### Phase 8: Redis & BullMQ Background Queue
- Install and configure Redis locally on Ubuntu.
- Build `QueueModule` with `@nestjs/bullmq` / `bullmq`:
  - `alert-check` worker: Periodically compares current stock prices against active alerts and generates notifications.
  - `market-tick` worker: Simulates market price variations and pushes updates.
- Implement **Graceful Degradation Fallback**: If Redis is not running or fails, the application catches the error, logs a clean warning, and continues operating without crashing.

### Phase 9: WebSockets & Real-Time Updates
- Build `StockMarketGateway` (`@WebSocketGateway({ cors: true })`).
- Support events:
  - `subscribeToStock(symbol)`
  - `stockPriceUpdate`
  - `alertTriggered` (sent to authenticated user private room)
  - `marketStatusUpdate`
- Integrate `socket.io-client` on frontend with auto-reconnection and connection status indicator.

### Phase 10: Frontend and Backend Integration & Polish
- Ensure all pages have consistent dark-navy styling, loading spinners, empty states, error toasts, and form validation.
- Verify CORS and token refresh mechanics on WebSocket handshakes.

### Phase 11: Testing, Verification & Final Documentation
- Extend automated test suite (`apps/api/test/e2e-level2.ts`) verifying:
  - 100% of new endpoints (Portfolio buy/sell, Alerts, News, Technical analysis math).
  - Background job execution.
  - WebSocket connection and event handling.
- Produce complete documentation:
  - `docs/LEVEL_2_DATABASE_CHANGES.md`
  - `docs/DATABASE_IMPLEMENTATION_GUIDE.md`
  - Updated `README.md`, `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `LEARNING_GUIDE.md`
  - `docs/LEVEL_2_COMPLETE_IMPLEMENTATION_REPORT.md`

---

## 7. Command Execution Protocols

Following your instructions, all commands will be strictly categorized:

- **MANUAL Commands (User-executed in your terminal):**
  - Used for operations requiring sudo/system credentials (e.g. `sudo apt install redis-server`).
  - I will provide the command, explain what it does, and wait for your confirmation before continuing.
- **AGENT Commands (Automated via tooling):**
  - Used for npm dependency installation, file generation, Prisma operations, and automated test execution.
  - Grouped logically and explained before execution.

---

## 8. Immediate Next Step

With Phase 1 (Analysis) complete, the very next step is:
1. Provide instructions for installing **Redis** locally on Ubuntu.
2. Await your confirmation to begin **Phase 2 (Market Dashboard)** and database schema updates.
