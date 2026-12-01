# StockSense AI — Level 3 Database Backup, Migration & Verification Guide

This document records the exact procedure for cloning the existing Level 1 + Level 2 database structure and data into the isolated Level 3 database.

---

## 1. Directory and Workspace Confirmation

- **Original Project Directory (Active Workspace):** `/home/developer/Desktop/AI_Stock_Platform`
  - All Level 3 development, Python AI/ML service, NestJS integration, Next.js frontend updates, and Prisma migrations will happen strictly here.
- **Backup Project Directory (Untouched):** `/home/developer/Desktop/AI_Stock_Platform (Copy)`
  - Preserved completely unchanged as an immutable offline snapshot of Level 1 and Level 2.

---

## 2. Database Environment & Connection Details

| Role | Database Name | Host | Port | Database User | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SOURCE (L1+L2)** | `stocksense_db` | `localhost` | `5432` | `stocksense_user` | Active (11 tables, 1,044 records) — **READ-ONLY** |
| **TARGET (L3)** | `stocksense_level3_db` | `localhost` | `5432` | `stocksense_user` | Existing, Verified Empty (0 tables) — **WRITE TARGET** |

> [!CAUTION]
> Under no circumstances will `stocksense_db` be modified, truncated, migrated, or overwritten. All write operations, migrations, and AI/ML data models will target `stocksense_level3_db` exclusively.

---

## 3. Read-Only Inspection Summary of `stocksense_db` (Source)

- **PostgreSQL Version:** PostgreSQL 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
- **Database Owner:** `stocksense_user`
- **Total Relations:** 11 Tables, 0 Views

### Table-by-Table Row Count Audit:

| Table Name | Primary Purpose | Record Count |
| :--- | :--- | :--- |
| `stocks` | Indian equities catalog (NSE/BSE) | 15 |
| `historical_prices` | 65 trading days daily OHLCV candles per stock | 975 |
| `financial_news` | Curated Indian market financial news articles | 5 |
| `users` | User accounts and authentication credentials | 16 |
| `watchlists` | User-created watchlists | 2 |
| `watchlist_stocks` | Stock links in user watchlists | 4 |
| `portfolios` | Virtual paper trading portfolios | 6 |
| `portfolio_holdings` | Active virtual stock positions | 6 |
| `portfolio_transactions` | Audit ledger of BUY/SELL orders | 11 |
| `stock_alerts` | Price threshold alerts | 3 |
| `notifications` | In-app user notifications | 6 |
| **TOTAL RECORDS** | | **1,044** |

### Custom PostgreSQL Enums Present:
- `Role` (`USER`, `ADMIN`)
- `AlertCondition` (`ABOVE`, `BELOW`)
- `AlertStatus` (`ACTIVE`, `TRIGGERED`, `DISABLED`)
- `NotificationType` (`PRICE_ALERT`, `PORTFOLIO`, `MARKET_NEWS`, `SYSTEM`)
- `NewsCategory` (`MARKET`, `ECONOMY`, `EARNINGS`, `TECHNOLOGY`)

---

## 4. Read-Only Inspection Summary of `stocksense_level3_db` (Target)

- **Database Status:** Exists in local PostgreSQL 16 on `localhost:5432`.
- **Ownership:** `stocksense_user`.
- **Public Schema Relations:** **0 tables found**. The database is clean, unpopulated, and ready for restoration.

---

## 5. Proposed Backup and Restore Commands (Pending Approval)

### Operation 1: Export Snapshot from `stocksense_db`
- **Exact Command:**
  ```bash
  PGPASSWORD=**** pg_dump -U stocksense_user -h localhost -d stocksense_db -F c -b -v -f /home/developer/Desktop/AI_Stock_Platform/stocksense_db_level2_backup.dump
  ```
- **What it does:** Generates a compressed, custom-format PostgreSQL dump file (`stocksense_db_level2_backup.dump`) capturing the complete schema, enums, tables, constraints, foreign keys, indexes, and rows from `stocksense_db`.
- **Source Database:** `stocksense_db`
- **Target Database:** None (writes to local file).
- **Read/Modify:** **READ-ONLY** on `stocksense_db`. No data is modified.

### Operation 2: Restore Schema and Data into `stocksense_level3_db`
- **Exact Command:**
  ```bash
  PGPASSWORD=**** pg_restore -U stocksense_user -h localhost -d stocksense_level3_db -v /home/developer/Desktop/AI_Stock_Platform/stocksense_db_level2_backup.dump
  ```
- **What it does:** Restores the exact schema, enums, 11 tables, constraints, foreign keys, and all 1,044 records into the already-created, empty `stocksense_level3_db`.
- **Source Database:** `stocksense_db_level2_backup.dump` (from `stocksense_db`)
- **Target Database:** `stocksense_level3_db`
- **Read/Modify:** **WRITE OPERATION** strictly targeting `stocksense_level3_db`. Does NOT touch `stocksense_db`.

---

## 6. Post-Restoration Verification Plan

Immediately after restoring, the following verification will be executed:
1. Compare table lists in both databases (`\dt`).
2. Verify row counts across all 11 tables to ensure 100% parity (exactly 1,044 records).
3. Verify all constraints and indexes in `stocksense_level3_db`.
4. Run a verification query against `stocksense_db` to prove its row counts and `updatedAt` timestamps remain unchanged.
5. Update `.env` and `apps/api/.env` in `/home/developer/Desktop/AI_Stock_Platform` to point `DATABASE_URL` to `stocksense_level3_db`.
6. Test Prisma connection against `stocksense_level3_db` using NestJS / Prisma Client.
