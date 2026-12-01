# StockSense AI — Database Design & Schema Specification (Level 1 & Level 2)

This document details the database architecture of **StockSense AI**, designed with **Prisma ORM** and stored in local **PostgreSQL (`stocksense_db`)**.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    users ||--o{ watchlists : "owns"
    users ||--o{ portfolios : "owns"
    users ||--o{ stock_alerts : "configures"
    users ||--o{ notifications : "receives"

    watchlists ||--o{ watchlist_stocks : "contains"
    stocks ||--o{ watchlist_stocks : "referenced_in"
    stocks ||--o{ historical_prices : "has_history"
    stocks ||--o{ portfolio_holdings : "held_as"
    stocks ||--o{ portfolio_transactions : "traded_in"
    stocks ||--o{ stock_alerts : "alerted_on"

    portfolios ||--o{ portfolio_holdings : "contains"
    portfolios ||--o{ portfolio_transactions : "records"

    users {
        string id PK "UUID"
        string fullName "VARCHAR"
        string email UK "VARCHAR (Unique)"
        string passwordHash "VARCHAR"
        Role role "ENUM (USER, ADMIN)"
        string refreshToken "VARCHAR (Hashed, Nullable)"
        datetime createdAt "TIMESTAMP"
        datetime updatedAt "TIMESTAMP"
    }

    stocks {
        string id PK "UUID"
        string symbol UK "VARCHAR (Unique, Indexed)"
        string companyName "VARCHAR (Indexed)"
        string exchange "VARCHAR (NSE / BSE)"
        string sector "VARCHAR (Indexed)"
        text description "TEXT"
        float currentPrice "FLOAT"
        float dayHigh "FLOAT"
        float dayLow "FLOAT"
        float change "FLOAT"
        float changePercent "FLOAT"
        string marketCap "VARCHAR"
        float peRatio "FLOAT"
        string volume "VARCHAR"
        boolean isSampleData "BOOLEAN"
    }

    historical_prices {
        string id PK "UUID"
        string stockId FK "UUID -> stocks.id"
        datetime date "TIMESTAMP"
        float open "FLOAT"
        float high "FLOAT"
        float low "FLOAT"
        float close "FLOAT"
        float volume "FLOAT"
        string timeframe "VARCHAR (1D, 1W, 1M)"
    }

    portfolios {
        string id PK "UUID"
        string name "VARCHAR"
        string userId FK "UUID -> users.id"
        float cashBalance "FLOAT (Default: 10,00,000)"
    }

    portfolio_holdings {
        string id PK "UUID"
        string portfolioId FK "UUID -> portfolios.id"
        string stockId FK "UUID -> stocks.id"
        int quantity "INT"
        float averageBuyPrice "FLOAT"
        float totalInvested "FLOAT"
    }

    portfolio_transactions {
        string id PK "UUID"
        string portfolioId FK "UUID -> portfolios.id"
        string stockId FK "UUID -> stocks.id"
        TransactionType type "ENUM (BUY, SELL)"
        int quantity "INT"
        float pricePerShare "FLOAT"
        float totalAmount "FLOAT"
        float realizedPnL "FLOAT"
    }

    stock_alerts {
        string id PK "UUID"
        string userId FK "UUID -> users.id"
        string stockId FK "UUID -> stocks.id"
        float targetPrice "FLOAT"
        AlertCondition condition "ENUM (ABOVE, BELOW)"
        AlertStatus status "ENUM (ACTIVE, TRIGGERED, DISABLED)"
    }

    notifications {
        string id PK "UUID"
        string userId FK "UUID -> users.id"
        string title "VARCHAR"
        string message "VARCHAR"
        NotificationType type "ENUM (PRICE_ALERT, PORTFOLIO, MARKET_NEWS, SYSTEM)"
        boolean isRead "BOOLEAN"
    }

    financial_news {
        string id PK "UUID"
        string title "VARCHAR"
        string summary "TEXT"
        string source "VARCHAR"
        string url "VARCHAR"
        NewsCategory category "ENUM"
        datetime publishedAt "TIMESTAMP"
        string[] relatedSymbols "ARRAY"
    }
```

---

## 2. Table Specifications Summary

1. **`users`**: Account identity and authentication credentials (`id`, `fullName`, `email`, `passwordHash`, `role`, `refreshToken`).
2. **`stocks`**: Indian equities catalog (`symbol`, `companyName`, `exchange`, `sector`, `description`, `currentPrice`, etc.).
3. **`watchlists`**: Custom user watchlists (`id`, `name`, `userId`).
4. **`watchlist_stocks`**: Join table with `@@unique([watchlistId, stockId])` preventing duplicate stocks.
5. **`historical_prices`**: Time-series OHLCV quotes for charts and technical indicators.
6. **`portfolios`**: Virtual paper-trading portfolios with starting cash of ₹10,00,000.
7. **`portfolio_holdings`**: Current inventory of shares, weighted average cost basis, and total invested value.
8. **`portfolio_transactions`**: Audit trail of executed virtual BUY and SELL orders with realized P&L.
9. **`stock_alerts`**: Target price triggers (`ABOVE` / `BELOW`) with active/triggered status.
10. **`notifications`**: In-app notifications with read/unread tracking.
11. **`financial_news`**: Curated market headlines and short snippets without copyright infringement.
