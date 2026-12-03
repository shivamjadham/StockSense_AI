# StockSense AI — Level 4 Database Clone & Parity Verification Report

## 1. Clone Metadata
- **Source Database:** `stocksense_level3_db` (Untouched, read-only during clone)
- **Target Database:** `stocksense_level4_db` (Pre-existing empty database; not dropped or recreated)
- **Original Level 1–2 Database:** `stocksense_db` (Completely untouched)
- **Backup File Location:** `/home/developer/Desktop/AI_Stock_Platform/backups/stocksense_level3_db_backup_20261201.dump` (120 KB custom format)
- **Backup Method:** `pg_dump -h localhost -U stocksense_user -Fc -f <backup_file> stocksense_level3_db`
- **Restore Method:** `pg_restore -h localhost -U stocksense_user -d stocksense_level4_db --no-owner --role=stocksense_user <backup_file>` (No `--clean` or destructive options)

---

## 2. Ownership & Permission Verification
Before restore, `stocksense_level4_db` was empty (`0` tables) and owned by `postgres`. Ownership and `public` schema `CREATE` privileges were safely granted to `stocksense_user` via:
- `ALTER DATABASE stocksense_level4_db OWNER TO stocksense_user;`
- `ALTER SCHEMA public OWNER TO stocksense_user;`
- `GRANT ALL ON SCHEMA public TO stocksense_user;`

Post-restore check confirms `stocksense_user` owns all 17 tables, sequences, and 9 PostgreSQL enum types in `stocksense_level4_db`.

---

## 3. Schema, Constraint & Record Count Parity

| Table Name | Source (`stocksense_level3_db`) | Target (`stocksense_level4_db`) | Status |
|---|---:|---:|---|
| `ai_recommendations` | 75 | 75 | Exact Match |
| `financial_news` | 5 | 5 | Exact Match |
| `historical_prices` | 975 | 975 | Exact Match |
| `ml_models` | 3 | 3 | Exact Match |
| `model_evaluations` | 54 | 54 | Exact Match |
| `news_sentiments` | 5 | 5 | Exact Match |
| `notifications` | 13 | 13 | Exact Match |
| `portfolio_holdings` | 13 | 13 | Exact Match |
| `portfolio_transactions` | 25 | 25 | Exact Match |
| `portfolios` | 11 | 11 | Exact Match |
| `shap_explanations` | 75 | 75 | Exact Match |
| `stock_alerts` | 4 | 4 | Exact Match |
| `stock_predictions` | 150 | 150 | Exact Match |
| `stocks` | 15 | 15 | Exact Match |
| `users` | 21 | 21 | Exact Match |
| `watchlist_stocks` | 4 | 4 | Exact Match |
| `watchlists` | 2 | 2 | Exact Match |

- **Primary Keys / Foreign Keys / Unique Constraints:** 37 in `stocksense_level3_db` vs **37** in `stocksense_level4_db`.
- **Indexes:** 52 in `stocksense_level3_db` vs **52** in `stocksense_level4_db`.
- **Prisma Migration History:** Levels 1–3 used `prisma db push` (no `_prisma_migrations` table existed). A baseline migration (`0001_level3_baseline`) was registered on `stocksense_level4_db` via `prisma migrate resolve --applied` so all Level 4 schema additions use clean versioned Prisma migrations without losing any rows.
- **Warnings or Errors:** None. Zero errors during `pg_dump`, `pg_restore`, and verification.
