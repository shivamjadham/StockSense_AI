# StockSense AI — Database Implementation & Migration Guide

This guide explains how to manage, migrate, and seed the PostgreSQL database (`stocksense_db`) using Prisma ORM.

---

## 1. Migration & Schema Synchronization Commands

To apply database schema changes in your local development environment:

```bash
# 1. Navigate to the API application workspace
cd /home/developer/Desktop/AI_Stock_Platform/apps/api

# 2. Push schema changes directly to PostgreSQL
npx prisma db push

# 3. Generate the updated Prisma Client TypeScript declarations
npx prisma generate
```

---

## 2. Verifying Database Tables in PostgreSQL

To verify that all 11 tables exist and are owned by `stocksense_user`:

```bash
PGPASSWORD=developer psql -h localhost -U stocksense_user -d stocksense_db -c "\dt"
```

**Expected Output:**
```text
                     List of relations
 Schema |          Name          | Type  |      Owner      
--------+------------------------+-------+-----------------
 public | financial_news         | table | stocksense_user
 public | historical_prices      | table | stocksense_user
 public | notifications          | table | stocksense_user
 public | portfolio_holdings     | table | stocksense_user
 public | portfolio_transactions | table | stocksense_user
 public | portfolios             | table | stocksense_user
 public | stock_alerts           | table | stocksense_user
 public | stocks                 | table | stocksense_user
 public | users                  | table | stocksense_user
 public | watchlist_stocks       | table | stocksense_user
 public | watchlists             | table | stocksense_user
(11 rows)
```

---

## 3. Database Seeding

To seed or re-seed the sample Indian bluechip stocks, historical OHLCV price series, and news:

```bash
npm run prisma:seed
```

---

## 4. Visual Inspection via Prisma Studio

To inspect, search, and edit database records in an interactive web GUI:

```bash
npm run prisma:studio
```
Prisma Studio will launch on `http://localhost:5555`.
