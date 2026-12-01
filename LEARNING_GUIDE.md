# StockSense AI — Comprehensive Beginner's Learning Guide

Welcome to the **StockSense AI Level 1 Learning Guide**!

This guide was created specifically for you to study on Day 2. It walks you step-by-step through the entire architecture, explaining not just **what** was built, but **why** it was built, **how** every piece communicates, and **what concepts** you need to master as you grow into a senior full-stack developer.

---

## 🧭 Table of Contents

1. [Big Picture: How Full-Stack Applications Work](#1-big-picture-how-full-stack-applications-work)
2. [Phase 1: Project Setup & Monorepo Architecture](#phase-1-project-setup--monorepo-architecture)
3. [Phase 2: Database Setup with PostgreSQL & Prisma ORM](#phase-2-database-setup-with-postgresql--prisma-orm)
4. [Phase 3: Backend Development with NestJS](#phase-3-backend-development-with-nestjs)
5. [Phase 4: Frontend Development with Next.js App Router & Tailwind](#phase-4-frontend-development-with-nextjs-app-router--tailwind)
6. [Phase 5: Frontend and Backend Integration](#phase-5-frontend-and-backend-integration)
7. [Phase 6: Authentication & Security Architecture](#phase-6-authentication--security-architecture)
8. [Phase 7: Testing & Final Verification](#phase-7-testing--final-verification)
9. [Important Concepts to Study on Day 2](#important-concepts-to-study-on-day-2)

---

## 1. Big Picture: How Full-Stack Applications Work

Before diving into code, let's understand the 3 core layers of any full-stack web application:

```mermaid
flowchart LR
    subgraph Client ["1. Frontend (Next.js)"]
        UI["Visual UI in Browser"]
        State["State Management (Redux)"]
        Fetch["HTTP Requests (Fetch)"]
        UI --> State --> Fetch
    end

    subgraph Server ["2. Backend (NestJS)"]
        Route["API Endpoints (/api/...)"]
        Auth["Guards & Authentication"]
        Logic["Business Logic (Services)"]
        ORM["Data Mapping (Prisma)"]
        Route --> Auth --> Logic --> ORM
    end

    subgraph Database ["3. Database (PostgreSQL)"]
        Tables["Relational Tables
        (users, stocks, watchlists)"]
    end

    Fetch -- "1. Sends JSON Request over HTTP" --> Route
    ORM -- "2. Executes SQL Queries" --> Tables
    Tables -- "3. Returns Row Data" --> ORM
    Route -- "4. Returns JSON Response" --> Fetch
```

1. **The Client (Frontend):** Runs in the user's browser. It captures button clicks, form submissions, and displays tables and charts.
2. **The Server (Backend API):** Runs continuously on a server (or your local computer). It receives requests from the frontend, validates input, checks user identity, enforces permissions, and talks to the database.
3. **The Database:** Stores permanent data on disk in structured relational tables.

---

## Phase 1: Project Setup & Monorepo Architecture

### 1. What did we build?
We built a **Monorepo** (monolithic repository) containing two separate web applications (`apps/web` and `apps/api`) and a shared types library (`packages/shared-types`), all managed from a single root folder with npm workspaces.

### 2. Why did we build it?
In beginner projects, developers often keep frontend and backend in separate repositories. A monorepo lets you:
- Share TypeScript interfaces across both frontend and backend without duplicating code.
- Run both applications together with a single command (`npm run dev`).
- Keep code, documentation, and database schemas versioned in one place.

### 3. Which technology did we use?
- **npm Workspaces**: Built directly into Node.js and npm without needing complex external tools like Lerna or Turborepo for Level 1.
- **TypeScript**: Adds static types to JavaScript to catch bugs before code even runs.

### 4. Which folders and files were created?
```text
├── package.json               # Root workspaces configuration and unified scripts
├── apps/
│   ├── web/                   # Next.js frontend application
│   └── api/                   # NestJS backend application
├── packages/
│   └── shared-types/          # TypeScript interfaces (Stock, User, Watchlist)
└── docs/                      # Technical documentation
```

### 5. What does each important file do?
- **`package.json` (root):** Contains `"workspaces": ["apps/*", "packages/*"]`. When you run `npm install`, npm links internal packages automatically.
- **`packages/shared-types/src/index.ts`:** Exports interfaces like `Stock`, `Watchlist`, and `User`. Both the NestJS backend and Next.js frontend import from this package.

### 6. Key Takeaway for Day 2
> In TypeScript monorepos, if you modify a shared interface in `packages/shared-types`, compile it using `npm run build:types` so that other apps see the updated `.d.ts` declaration files.

---

## Phase 2: Database Setup with PostgreSQL & Prisma ORM

### 1. What did we build?
We configured a local PostgreSQL database named `stocksense_db` with a dedicated user `stocksense_user`, and created a relational data schema using **Prisma ORM**.

### 2. Why did we build it?
Applications need a permanent storage engine. PostgreSQL is an enterprise-grade, open-source relational database. Prisma ORM acts as a bridge between TypeScript and PostgreSQL: instead of writing raw SQL strings (`SELECT * FROM users`), you write type-safe TypeScript methods (`prisma.user.findMany()`).

### 3. Which tables were created?
1. **`users`**: Stores user account details and password hashes.
2. **`stocks`**: Stores Indian stocks (symbol, company name, exchange, sector, sample price, PE ratio).
3. **`watchlists`**: Stores custom watchlists belonging to specific users.
4. **`watchlist_stocks`**: A **join table** linking a watchlist to a stock (Many-to-Many relationship).

### 4. Relationships Explained Simply
```mermaid
flowchart TD
    User["User: Rohan Sharma (id: 1)"]
    WL1["Watchlist: Tech Giants (userId: 1)"]
    WL2["Watchlist: Banking (userId: 1)"]

    WS1["Join Entry: WL1 + TCS"]
    WS2["Join Entry: WL1 + INFY"]
    WS3["Join Entry: WL2 + HDFCBANK"]

    Stock1["Stock: TCS"]
    Stock2["Stock: INFY"]
    Stock3["Stock: HDFCBANK"]

    User -->|1 to Many| WL1
    User -->|1 to Many| WL2
    WL1 --> WS1 --> Stock1
    WL1 --> WS2 --> Stock2
    WL2 --> WS3 --> Stock3
```

- **One-to-Many (`User` -> `Watchlist`):** One user can create multiple watchlists. Each watchlist belongs to exactly one user.
- **Many-to-Many (`Watchlist` <-> `Stock`):** A watchlist can contain many stocks; a single stock (like TCS) can appear in multiple watchlists. The `watchlist_stocks` table implements this relationship.
- **Compound Unique Constraint (`[watchlistId, stockId]`):** Guarantees that the exact same stock cannot be added twice to the same watchlist.
- **Cascade Deletion (`onDelete: Cascade`):** If a user deletes a watchlist, PostgreSQL automatically deletes all join rows in `watchlist_stocks`.

### 5. Important Commands
```bash
# Push schema changes to PostgreSQL
npm --workspace=@stocksense/api run prisma:push

# Generate the TypeScript Prisma client
npm run prisma:generate

# Run the seed script to load 15 Indian stocks
npm run prisma:seed
```

---

## Phase 3: Backend Development with NestJS

### 1. What did we build?
A modular REST API server using **NestJS** running on `http://localhost:8000/api` with interactive Swagger API documentation at `/api/docs`.

### 2. Why NestJS?
NestJS uses **Angular-inspired architecture** for Node.js. It organizes code into:
- **Modules**: Group related functionality (e.g. `StocksModule`, `AuthModule`).
- **Controllers**: Handle incoming HTTP requests, route paths, and HTTP status codes.
- **Services**: Execute core business logic and database queries.
- **DTOs (Data Transfer Objects)**: Validate incoming data with decorators (`@IsEmail()`, `@MinLength(6)`).

### 3. How NestJS Handles a Request
```text
HTTP Request (POST /api/auth/register)
  │
  ▼
1. ValidationPipe: Checks DTO decorators (@IsString(), @IsEmail())
  │
  ▼
2. Controller (@Post('register')): Receives validated body
  │
  ▼
3. Service (AuthService): Hashes password, calls prisma.user.create()
  │
  ▼
4. Database (PostgreSQL): Saves record
  │
  ▼
5. Controller: Returns HTTP 201 Created with SafeUser & JWT tokens
```

### 4. Endpoints Implemented
- `GET /api/health` — Checks database connectivity.
- `POST /api/auth/register` — Registers new account with hashed password.
- `POST /api/auth/login` — Verifies password and returns JWT tokens.
- `POST /api/auth/refresh` — Exchanges refresh token for new access token.
- `POST /api/auth/logout` — Revokes refresh token in database.
- `GET /api/auth/me` — Fetches current user profile (protected).
- `GET /api/stocks` — Paginated stock listing with filtering.
- `GET /api/stocks/search?q=...` — Keyword autocomplete search.
- `GET /api/stocks/:id` — Full stock details.
- `GET /api/stocks/overview/market` — Benchmark index data (NIFTY 50, SENSEX).
- `GET /api/watchlists` — Fetches current user's watchlists.
- `POST /api/watchlists` — Creates a new watchlist.
- `POST /api/watchlists/:id/stocks` — Adds a stock to a watchlist.
- `DELETE /api/watchlists/:id/stocks/:stockId` — Removes a stock.
- `DELETE /api/watchlists/:id` — Deletes a watchlist.

---

## Phase 4: Frontend Development with Next.js App Router & Tailwind

### 1. What did we build?
A modern, dark-navy fintech dashboard built using **Next.js 14 App Router** and styled with **Tailwind CSS**.

### 2. Why Next.js App Router?
- **File-System Routing:** Each folder inside `src/app/` represents a URL route:
  - `src/app/login/page.tsx` -> `/login`
  - `src/app/dashboard/page.tsx` -> `/dashboard`
  - `src/app/stocks/[id]/page.tsx` -> `/stocks/123` (Dynamic route)
- **Built-in Server and Client Components:** Mark interactive components with `'use client'` to handle user input, button clicks, and Redux state.

### 3. Visual Layout Architecture
```text
┌─────────────────────────────────────────────────────────────┐
│                       Top Header Bar                        │
│   [Indian Markets (NSE/BSE)]     [Sample Data Active Badge] │
├──────────────┬──────────────────────────────────────────────┤
│              │                                              │
│   Sidebar    │                Page Content                  │
│              │                                              │
│ • Dashboard  │  • Sample Data Disclaimer Banner             │
│ • Explorer   │  • Metric Cards (NIFTY 50, SENSEX)           │
│ • Watchlists │  • Stock Catalog Tables                      │
│ • Profile    │  • Modals ("Add to Watchlist")               │
│              │                                              │
│ • Sign Out   │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

### 4. Important UI Components
- **`SampleDataBanner.tsx`**: Displays a prominent warning explaining that all stock prices and metrics are sample data for development research, complying with our zero-cost requirement.
- **`AddToWatchlistModal.tsx`**: Reusable popup dialog allowing users to pick an existing watchlist or create a new one on the fly.
- **`DashboardLayout.tsx`**: Wraps authenticated pages with the persistent Sidebar and Header, automatically redirecting logged-out visitors to `/login`.

---

## Phase 5: Frontend and Backend Integration

### 1. How does the Frontend talk to the Backend?
We built a centralized API service in `src/lib/api.ts`. Every request uses standard JavaScript `fetch()`:

```typescript
// Example from src/lib/api.ts
async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = localStorage.getItem('stocksense_access_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  // Automatic token refresh handling on 401...
  return response.json();
}
```

### 2. Redux Toolkit for State Management
- **Why Redux?** When a user logs in, their profile (`fullName`, `email`, `role`) must be available everywhere (in the Sidebar, Header, Profile page, etc.) without re-fetching from the server on every page switch.
- **`authSlice.ts`**: Stores `user`, `isAuthenticated`, and `isLoading`.
- **`Providers.tsx`**: On application load, checks `localStorage` for stored tokens, validates the session against `/api/auth/me`, and initializes Redux state.

---

## Phase 6: Authentication & Security Architecture

### 1. Why Dual JWT Tokens?
A single permanent token is dangerous: if an attacker steals it, they can access the account forever. Dual tokens solve this:

```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant App as Next.js App
    participant API as NestJS API
    participant DB as PostgreSQL

    User->>App: Enters email & password
    App->>API: POST /api/auth/login
    API->>DB: Check password hash with bcrypt
    DB-->>API: Password Match
    API->>DB: Store hashed Refresh Token
    API-->>App: Access Token (15 min) + Refresh Token (7 days)

    Note over App,API: User browses app using Access Token

    App->>API: GET /api/watchlists (Bearer AccessToken)
    API-->>App: 401 Unauthorized (Token expired after 15m)

    Note over App,API: Silent Background Refresh
    App->>API: POST /api/auth/refresh (RefreshToken)
    API->>DB: Compare hashed RefreshToken
    API-->>App: Fresh Access Token (15 min)
    App->>API: Retry GET /api/watchlists
    API-->>App: HTTP 200 OK (Seamless experience!)
```

### 2. User Isolation Security
In multi-user applications, User A must never see or alter User B's private watchlists.
- In `WatchlistsService`:
  ```typescript
  if (watchlist.userId !== currentUserId) {
    throw new ForbiddenException('You do not have permission to access this watchlist.');
  }
  ```
- This security check was verified in our automated tests and returned `403 Forbidden` when tested.

---

## Phase 7: Testing & Final Verification

We executed an automated verification test suite (`apps/api/test/e2e-suite.ts`) testing 25 distinct scenarios:

| # | Test Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- |
| 1 | Health API check | Status 200, DB connected | ✅ PASS |
| 2 | New user registration | Status 201, Returns tokens & user | ✅ PASS |
| 3 | Duplicate email registration | Status 409 Conflict | ✅ PASS |
| 4 | Login with wrong password | Status 401 Unauthorized | ✅ PASS |
| 5 | Login with valid credentials | Status 200, Returns fresh tokens | ✅ PASS |
| 6 | Access protected `/auth/me` | Status 200, Returns user profile | ✅ PASS |
| 7 | Access with fake/invalid token | Status 401 Unauthorized | ✅ PASS |
| 8 | Refresh token exchange | Status 200, Returns new access token | ✅ PASS |
| 9 | Stock catalog pagination | Status 200, sampleData: true | ✅ PASS |
| 10 | Stock search by symbol | Status 200, matches query | ✅ PASS |
| 11 | Stock details by ID | Status 200, returns stock | ✅ PASS |
| 12 | Non-existent stock lookup | Status 404 Not Found | ✅ PASS |
| 13 | Create custom watchlist | Status 201 Created | ✅ PASS |
| 14 | Add stock to watchlist | Status 201 Created | ✅ PASS |
| 15 | Add duplicate stock to watchlist | Status 409 Conflict | ✅ PASS |
| 16 | User data isolation test | Status 403 Forbidden | ✅ PASS |
| 17 | Remove stock from watchlist | Status 200 OK | ✅ PASS |
| 18 | Delete watchlist | Status 200 OK | ✅ PASS |
| 19 | User logout | Status 200, Revokes refresh token | ✅ PASS |
| 20-25 | Frontend pages HTTP 200 checks | All 6 pages return 200 OK | ✅ PASS |

---

## Level 2 — Phase 2: Professional Indian Market Dashboard

### 1. What did we build?
In Phase 2, we transformed the basic Level 1 stock list into a comprehensive **Indian Market Intelligence Dashboard**:
- **Indian Market Trading Hours Engine:** Automatically calculates Indian Standard Time (IST = UTC + 5:30) and evaluates whether the National Stock Exchange (NSE) and Bombay Stock Exchange (BSE) are in Pre-Market (9:00 - 9:15 AM), Regular Trading (9:15 AM - 3:30 PM), or Closed/Weekend.
- **Top Navigation Status Pill:** Added a live status badge to `Header.tsx` displaying `🟢 NSE/BSE: OPEN` or `🔴 NSE/BSE: CLOSED` across every page.
- **Market Breadth Indicator (Advance/Decline Ratio):** A visual dual-color progress bar displaying the number of advancing stocks (green) versus declining stocks (red) in the market.
- **Top Gainers, Top Losers & Most Active:** Categorized stock screening tables dynamically sorted by percentage change and trading volume.
- **Sector Quick-Filters:** Instant category filters for IT, Banking, Energy, Automobile, FMCG, and Healthcare.
- **Manual Data Refresh Button:** Allows the user to trigger immediate dashboard synchronization.

### 2. Why did we build it?
Professional traders and investors do not simply look at an alphabetical list of stocks. They need:
1. **Market Health at a Glance:** Knowing whether the market is open and whether more stocks are rising (bullish breadth) or falling (bearish breadth).
2. **Actionable Movers:** Immediate visibility into the day's top gainers and top losers.
3. **Session Timing:** Knowing exact Indian market operating hours to understand when price updates occur.

### 3. How does the code work?

#### Indian Market Status Calculation (`apps/api/src/stocks/stocks.service.ts`)
```typescript
const now = new Date();
const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
const istTime = new Date(utcTime + 3600000 * 5.5); // UTC + 5:30 for India

const dayOfWeek = istTime.getDay(); // 0 = Sun, 6 = Sat
const totalMinutes = istTime.getHours() * 60 + istTime.getMinutes();

if (dayOfWeek === 0 || dayOfWeek === 6) {
  // Weekend
  return { isOpen: false, session: 'WEEKEND', ... };
}

if (totalMinutes >= 540 && totalMinutes < 555) {
  // 9:00 AM - 9:15 AM IST
  return { isOpen: false, session: 'PRE_OPEN', ... };
} else if (totalMinutes >= 555 && totalMinutes < 930) {
  // 9:15 AM - 3:30 PM IST (Normal Session)
  return { isOpen: true, session: 'REGULAR_OPEN', ... };
} else {
  return { isOpen: false, session: 'CLOSED', ... };
}
```

#### Advance / Decline Market Breadth Calculation
```typescript
let advances = 0;
let declines = 0;
let unchanged = 0;

for (const stock of allStocks) {
  const chg = stock.changePercent ?? 0;
  if (chg > 0) advances++;
  else if (chg < 0) declines++;
  else unchanged++;
}
```

### 4. Important Files Modified & Created
- **`packages/shared-types/src/index.ts`:** Added `MarketStatus`, `MarketBreadth`, and `MarketDashboardData` interfaces.
- **`apps/api/src/stocks/stocks.service.ts`:** Implemented `getIndianMarketStatus()` and `getMarketDashboard()`.
- **`apps/api/src/stocks/stocks.controller.ts`:** Added `@Get('dashboard/market')` and `@Get('market-status')`.
- **`apps/web/src/components/layout/Header.tsx`:** Added persistent live market status pill with auto-polling.
- **`apps/web/src/app/dashboard/page.tsx`:** Complete overhaul featuring Breadth bar, Gainers/Losers tabs, Sector filters, and live market timers.

### 5. How to Test Phase 2
Run the automated test suite:
```bash
npm test
```
Or inspect via curl:
```bash
# Check Market Status
curl -s http://localhost:8000/api/stocks/market-status

# Check Full Dashboard Dataset
curl -s http://localhost:8000/api/stocks/dashboard/market | jq .breadth
```

---

## Important Concepts to Study on Day 2

1. **Prisma Schema & Relations:** Review `apps/api/prisma/schema.prisma`. Notice how `@relation`, `@unique`, and `@@map` work.
2. **NestJS Dependency Injection:** Look at `apps/api/src/stocks/stocks.controller.ts`. Notice how `constructor(private readonly stocksService: StocksService)` automatically injects the service without calling `new StocksService()`.
3. **JWT Guards & Custom Decorators:** Look at `apps/api/src/common/guards/jwt-auth.guard.ts` and `apps/api/src/common/decorators/current-user.decorator.ts`.
4. **React Hook Form + Zod Validation:** Look at `apps/web/src/app/login/page.tsx` and `register/page.tsx` to understand schema-based frontend form validation.
5. **Redux Toolkit Slices:** Look at `apps/web/src/lib/slices/authSlice.ts` to see how modern Redux eliminates traditional boilerplate.
