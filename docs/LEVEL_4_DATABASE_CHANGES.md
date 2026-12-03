# StockSense AI — Level 4 Database Changes & Migration History

## 1. How Level 4 Differs From Level 3
- **Database Name:** `stocksense_level4_db` (cloned from `stocksense_level3_db`, leaving `stocksense_level3_db` and `stocksense_db` 100% untouched).
- **Migration Management:** Level 4 tracks schema changes using versioned **Prisma Migrations** (`apps/api/prisma/migrations/`) starting from baseline `0001_level3_baseline`.
- **Total Tables:** Increased from **17** (Level 3) to **23** (Level 4) plus `_prisma_migrations`.

---

## 2. New Level 4 Tables & Purpose

| Table Name | Migration | Purpose | Foreign Keys |
|---|---|---|---|
| `risk_analyses` | `0002_phase2_risk_management` | Stores stock volatility, max drawdown, Sharpe Ratio, Beta, VaR (95/99%), and documented assumptions. | `stockId -> stocks(id)` |
| `portfolio_risk_snapshots` | `0002_phase2_risk_management` | Stores virtual portfolio HHI concentration, diversification score, volatility, VaR, and sizing notes. | `portfolioId -> portfolios(id)` |
| `rag_documents` | `0003_phase3_rag_assistant` | Stores indexed research text chunks (profiles, predictions, recommendations, sentiment, risk) and local vector embeddings. | `stockId -> stocks(id)` |
| `rag_query_logs` | `0003_phase3_rag_assistant` | Stores user Q&A history and cited sources, isolated strictly per user. | `userId -> users(id)`, `stockId -> stocks(id)` |
| `mlflow_run_records` | `0004_phase4_mlflow_models` | Links `ml_models` to local MLflow run IDs, metrics snapshots, params, and production active flag. | `modelId -> ml_models(id)` |
| `model_drift_reports` | `0005_phase5_drift_monitoring` | Tracks feature PSI/KS drift scores separately from realized RMSE performance degradation. | `modelId -> ml_models(id)`, `stockId -> stocks(id)` |

---

## 3. Applied Migration Files
1. `0001_level3_baseline`: Marked existing 17 Level 3 tables and 9 enums as applied without altering data.
2. `0002_phase2_risk_management`: Created `RiskLevel` enum, `risk_analyses`, and `portfolio_risk_snapshots`.
3. `0003_phase3_rag_assistant`: Created `rag_documents` and `rag_query_logs`.
4. `0004_phase4_mlflow_models`: Created `mlflow_run_records`.
5. `0005_phase5_drift_monitoring`: Created `model_drift_reports`.
