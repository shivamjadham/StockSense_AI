# StockSense AI — Level 4 Implementation Plan
## Production Readiness, Advanced AI, Risk Management, DevOps, and Monitoring

---

## 1. Purpose & Phase 1 Verification Summary

This document presents the complete architectural analysis, database cloning plan, schema design, and phase-wise roadmap to upgrade **StockSense AI** from **Level 3** to **Level 4** inside the active workspace (`/home/developer/Desktop/AI_Stock_Platform`).

### Verified Environment & Isolation Status
- **Active Project Folder:** `/home/developer/Desktop/AI_Stock_Platform`
- **Backup Project Folders (Strictly Untouched):** `/home/developer/Desktop/AI_Stock_Platform (Copy)` and `/home/developer/Desktop/AI_Stock_Platform (Copy 2)`
- **Hardware Capacity:** ~412 GB free NVMe disk space, 23 GiB RAM (~13 GiB available), CPU-only environment (no paid GPU).
- **Database Inventory (PostgreSQL 16.15 on `localhost:5432`):**
  - `stocksense_db` (owner: `stocksense_user`) — Level 1/2 database (**never modify**).
  - `stocksense_level3_db` (owner: `stocksense_user`) — Level 3 database (**source only; never modify**). Contains 17 tables, 9 enums, and 1,500+ rows.
  - `stocksense_level4_db` (owner: `postgres`) — Pre-created Level 4 database (**currently empty: 0 tables, 0 objects**). Note: `stocksense_user` currently lacks `CREATE` privilege on `public` schema in `stocksense_level4_db`, which must be granted safely before restore and Prisma migrations.
- **Redis:** Running locally on `localhost:6379` (`redis-cli ping` -> `PONG`).
- **Installed Python Packages (`ai-service/.venv`):** FastAPI 0.165, Uvicorn 0.55, Scikit-learn 1.9.1, XGBoost 2.0.3, SHAP 0.54.1, PyTorch 2.15.0+cpu, Transformers 5.24.1, Pandas 3.1.1, Pytest 9.2.0.

---

## 2. Existing Project Architecture & Features (Levels 1–3)

StockSense AI uses an npm workspace monorepo (`apps/*`, `packages/*`) paired with a Python FastAPI AI microservice:

```mermaid
flowchart TD
    Browser["User Browser"] --> Next["Next.js 14 Frontend (:3000)\nApp Router, Tailwind, Redux, Recharts, Lightweight Charts"]
    Next -->|"REST + JWT & Socket.IO"| Nest["NestJS 10 API Gateway (:8000)\nPrisma ORM, Passport JWT, Swagger, BullMQ"]
    Nest -->|"HTTP REST"| FastAPI["Python FastAPI AI Service (:8001)\nXGBoost, RF, LinearReg, FinBERT, SHAP"]
    Nest --> Redis["Redis 7 (:6379)\nBullMQ stocksense-market-queue"]
    Nest --> PG[("PostgreSQL 16 (:5432)\nstocksense_level3_db")]
    FastAPI --> PG
```

### Existing Modules & Features to Preserve
1. **Authentication & Users (`auth`, `users`):** JWT access/refresh tokens, `bcryptjs` hashing, `Role` enum (`USER`, `ADMIN`).
2. **Market Explorer & Charts (`stocks`, `/stocks/[id]`):** NSE/BSE sample stock catalog, historical OHLCV candles, SMA/EMA/RSI/MACD/Bollinger technical analysis, benchmark comparisons, IST market session status.
3. **Watchlists (`watchlists`):** User-specific custom watchlists.
4. **Virtual Portfolio (`portfolios`):** Paper trading with ₹10,00,000 initial balance, holdings, weighted avg price, realized/unrealized P&L, transaction ledger.
5. **Financial News & Alerts (`news`, `alerts`, `notifications`, `queue`, `gateway`):** Market news feed, price threshold alerts, BullMQ background alert checks every 30s, real-time WebSocket streaming.
6. **Level 3 AI/ML (`ai` module + `ai-service`):**
   - Models: Linear Regression Baseline, Random Forest Regressor, XGBoost Regressor (18 engineered features, chronological 80/20 split).
   - FinBERT (`ProsusAI/finbert` with offline financial lexicon fallback).
   - Multi-factor recommendation engine (`BULLISH`, `BEARISH`, `NEUTRAL`).
   - SHAP TreeExplainer feature attributions.
   - Frontend views: `/ai-predictions`, `/ai-sentiment`.

---

## 3. Proposed Level 4 Architecture

Level 4 upgrades StockSense AI into a production-ready, observable, risk-aware, and test-hardened system using **100% free and open-source local tooling**:

```mermaid
flowchart TD
    Browser --> Next["Next.js 14 (:3000)\n+ /risk, /assistant, /monitoring, /health"]
    Next -->|"Rate-Limited HTTPS/HTTP + Helmet Headers"| Nest["NestJS 10 (:8000)\n+ Security Guards, Throttler, Structured Logs, /api/metrics"]
    Nest --> Redis["Redis 7 (:6379)\nBullMQ + Cache"]
    Nest -->|"REST"| FastAPI["FastAPI (:8001)\n+ Risk Engine, Local RAG, MLflow, Drift Detector, /metrics"]
    FastAPI --> MLflow["Local MLflow Tracking (:5000)\nSQLite/File Backend + Artifacts"]
    Nest --> PG4[("PostgreSQL 16 (:5432)\nstocksense_level4_db")]
    FastAPI --> PG4
    Prom["Prometheus (:9090, Optional Local/Docker)"] -->|Scrapes| Nest
    Prom -->|Scrapes| FastAPI
    Graf["Grafana (:3001, Optional Local/Docker)"] --> Prom
```

### Zero-Cost Technology Choices for Level 4
| Capability | Zero-Cost Tooling | Hardware / Fallback Notes |
|---|---|---|
| **Risk Management** | NumPy / Pandas / SciPy on existing `historical_prices` & `portfolio_holdings` | Pure local math; zero external APIs. |
| **RAG Embeddings & Vector Store** | Local `sentence-transformers` (`all-MiniLM-L6-v2`, ~90 MB) + FAISS / NumPy cosine similarity (or TF-IDF offline fallback) | Runs fast on CPU without cloud API keys. |
| **RAG Answer Generation** | Local `google/flan-t5-base` / Ollama (if installed) with **strict deterministic grounded synthesis fallback** | Never fabricates numbers; cites exact DB source IDs/dates. |
| **Experiment Tracking** | Open-source `mlflow` (local tracking URI `sqlite:///mlflow.db` or `mlruns/`) | Zero paid cloud hosting. |
| **Drift Monitoring** | `scipy.stats` (KS-test, Population Stability Index - PSI, rolling MAE/RMSE/DirAcc) | Distinguishes data drift from market volatility / insufficient data. |
| **Testing** | Jest + Supertest (NestJS), Pytest (FastAPI), Vitest/Testing Library (Next.js) | Isolated fixtures/test DB mocks; never touches prod/Level 3 DBs. |
| **Security** | `helmet`, `@nestjs/throttler`, `RolesGuard`, DTO validation, redaction logger | Zero secrets committed; `.env.example` placeholders only. |
| **Containerization** | Docker + Docker Compose (`docker-compose.yml`, multi-stage Dockerfiles) | Strictly optional; local Ubuntu workflow stays 100% intact. |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) on free `ubuntu-latest` | Lint, typecheck, build, unit tests without touching local DBs. |
| **Monitoring** | Structured JSON logging + `prom-client` / `prometheus-fastapi-instrumentator` + Prometheus/Grafana config + `/health` & `/monitoring` UI | Works immediately in-app even without external Prometheus running. |

---

## 4. Safe Database Cloning Plan (Level 3 -> Level 4)

### Step-by-Step Cloning Workflow
1. **Pre-Flight Checks (Verified):**
   - Source: `stocksense_level3_db` (17 tables, 9 enums, non-empty).
   - Target: `stocksense_level4_db` (0 tables, 0 objects — empty).
   - Ownership check revealed `stocksense_level4_db` is currently owned by `postgres` and `stocksense_user` cannot `CREATE` in schema `public` yet.
2. **Permission Preparation on Target Only (`stocksense_level4_db`):**
   - Run as `postgres` on `stocksense_level4_db` only:
     - `ALTER DATABASE stocksense_level4_db OWNER TO stocksense_user;`
     - `ALTER SCHEMA public OWNER TO stocksense_user;`
     - `GRANT ALL ON SCHEMA public TO stocksense_user;`
   - Does NOT drop or recreate `stocksense_level4_db`.
3. **Backup Source Database (`stocksense_level3_db`):**
   - Save custom-format backup outside the backup project folders:
     `/home/developer/Desktop/AI_Stock_Platform/backups/stocksense_level3_db_backup.dump`
   - Command: `pg_dump -h localhost -U stocksense_user -Fc -f <backup_file> stocksense_level3_db`
   - Read-only against `stocksense_level3_db`.
4. **Restore Into Target Database (`stocksense_level4_db`):**
   - Command: `pg_restore -h localhost -U stocksense_user -d stocksense_level4_db --no-owner --role=stocksense_user <backup_file>`
   - **No `--clean`, no `--create`, no `DROP`.**
5. **Verification & Baseline Prisma Migration History:**
   - Compare all 17 table row counts, PKs, FKs, unique constraints, indexes, enums, and privileges between `stocksense_level3_db` and `stocksense_level4_db`.
   - Since Levels 1–3 used `prisma db push` (no `_prisma_migrations` table exists yet in `stocksense_level3_db`), initialize a clean Prisma baseline migration history (`0001_level3_baseline`) on `stocksense_level4_db` using `prisma migrate resolve --applied` so all future Level 4 schema additions use proper versioned **Prisma migrations** (`prisma migrate dev`) without resetting or losing any existing records.
   - Generate `docs/LEVEL_4_DATABASE_CLONE_REPORT.md`.
6. **Project Configuration Switch:**
   - Update `DATABASE_URL` in `/home/developer/Desktop/AI_Stock_Platform/.env`, `apps/api/.env`, and `.env.example` (placeholder in example) to `stocksense_level4_db`.
   - Verify `SELECT current_database();` via both `psql` and Prisma returns `stocksense_level4_db`.

---

## 5. Proposed Level 4 Database Schema Additions

All new tables connect cleanly to existing `Stock`, `User`, `MlModel`, and `Portfolio` tables using foreign keys and indexes, preserving 100% of Level 1–3 records:

1. **`RiskAnalysis`** (`risk_analyses`)
   - `id`, `stockId` (FK -> `stocks`), `calculationPeriodDays`, `historicalVolatility`, `annualizedVolatility`, `maxDrawdown`, `sharpeRatio`, `beta`, `var95`, `var99`, `riskLevel` (`LOW`/`MEDIUM`/`HIGH`), `assumptions` (Json), `calculatedAt`.
2. **`PortfolioRiskSnapshot`** (`portfolio_risk_snapshots`)
   - `id`, `portfolioId` (FK -> `portfolios`), `concentrationScore`, `diversificationScore`, `portfolioVolatility`, `portfolioVar95`, `allocationBreakdown` (Json), `positionSizingNotes` (Json), `calculatedAt`.
3. **`RagDocument`** (`rag_documents`)
   - `id`, `stockId` (optional FK -> `stocks`), `sourceType` (`STOCK_PROFILE`, `PREDICTION`, `RECOMMENDATION`, `SENTIMENT`, `RISK`, `TECHNICAL`), `sourceId`, `title`, `content`, `embeddingModel`, `embedding` (Float[] or Json for zero-extension pg compatibility), `updatedAt`.
4. **`RagQueryLog`** (`rag_query_logs`)
   - `id`, `userId` (FK -> `users`), `stockId` (optional FK -> `stocks`), `question`, `answer`, `sourcesUsed` (Json), `generationMode` (`LOCAL_LLM` | `RETRIEVAL_SYNTHESIS`), `createdAt`.
5. **`MlflowRunRecord`** (`mlflow_run_records`) *(links Prisma `MlModel` with local MLflow runs)*
   - `id`, `modelId` (FK -> `ml_models`), `mlflowRunId`, `mlflowExperimentId`, `artifactUri`, `metricsSnapshot` (Json), `paramsSnapshot` (Json), `isActiveProduction` (Boolean), `createdAt`.
6. **`ModelDriftReport`** (`model_drift_reports`)
   - `id`, `modelId` (FK -> `ml_models`), `stockId` (optional FK -> `stocks`), `dataDriftScore` (PSI/KS statistic), `dataDriftStatus` (`NORMAL`/`WARNING`/`DRIFT_DETECTED`/`INSUFFICIENT_DATA`), `performanceStatus` (`NORMAL`/`DEGRADED`/`INSUFFICIENT_DATA`), `baselineRmse`, `recentRmse`, `predictionMeanShift`, `featureDriftDetails` (Json), `evaluatedSamples`, `checkedAt`.
7. **`SystemHealthLog`** (`system_health_logs`) *(optional lightweight snapshot/audit table for observability history)*
   - `id`, `serviceName`, `status`, `latencyMs`, `details` (Json), `recordedAt`.

---

## 6. Proposed New API Endpoints & Frontend Pages

### Backend APIs (NestJS `/api/*` & FastAPI `/api/v1/*`)
- **Risk Management:**
  - `GET /api/risk/stock/:stockId` — Computes/retrieves stock volatility, drawdown, Sharpe ratio, Beta, VaR (95%/99%), and risk classification.
  - `GET /api/risk/portfolio` — Portfolio-level concentration, allocation breakdown, and position-sizing analysis (JWT protected).
- **AI Research Assistant (RAG):**
  - `POST /api/assistant/ask` — Grounded Q&A with citations, clearly separating facts, model explanations, and missing data (JWT protected).
  - `POST /api/assistant/reindex` — Admin/triggered re-indexing of stock/prediction/sentiment/risk documents.
  - `GET /api/assistant/history` — User-scoped query history (isolated per user).
- **MLflow & Model Management:**
  - `GET /api/ai/experiments` — Lists MLflow runs, parameters, metrics, and versions.
  - `POST /api/ai/models/:modelId/activate` — Sets active production model (Admin-restricted).
- **Model Drift Monitoring:**
  - `GET /api/ai/drift` — Lists drift reports, feature distribution shifts, and actual-vs-predicted tracking.
  - `POST /api/ai/drift/check` — Triggers drift analysis run.
- **Observability & Monitoring:**
  - `GET /api/health/detailed` — Authenticated/Admin check for DB, Redis, BullMQ, FastAPI, MLflow, and disk/memory metrics.
  - `GET /api/metrics` — Prometheus-compatible metrics endpoint.

### Frontend Pages (`apps/web/src/app/*`)
- `/risk` — **Risk Management Dashboard** (Volatility, Max Drawdown, Sharpe, Beta, VaR, Portfolio Position Sizing, Assumptions & Disclaimer).
- `/assistant` — **AI Research Assistant (RAG)** (Interactive research chat, stock selector, cited sources, loading/empty/error states).
- `/monitoring` — **MLOps & Model Drift Dashboard** (Active model badge, MLflow run comparison, Drift warnings, actual vs predicted metrics, service health).
- Updated `Sidebar.tsx` and existing `/ai-predictions` & `/portfolio` pages to cross-link risk & assistant tools cleanly.

---

## 7. Sequential Phase-Wise Implementation Plan

1. **Phase 1: Project Analysis & Architecture** *(Current Phase)* — Produce `docs/LEVEL_4_IMPLEMENTATION_PLAN.md`, inspect DBs, await user approval.
2. **Database Cloning & Configuration** — Prepare permissions on `stocksense_level4_db`, `pg_dump` `stocksense_level3_db`, `pg_restore` to `stocksense_level4_db`, verify parity, create `docs/LEVEL_4_DATABASE_CLONE_REPORT.md`, switch `.env`, baseline Prisma migrations.
3. **Phase 2: Advanced Risk Management** — Schema migration, Python/NestJS risk engine (Volatility, Max Drawdown, Sharpe, Beta, VaR, Portfolio sizing), unit tests.
4. **Phase 3: AI Research Assistant (RAG)** — Document ingestion, local embeddings (`sentence-transformers` or offline TF-IDF fallback), citation-grounded retrieval & synthesis, user-isolated history.
5. **Phase 4: MLflow & Model Management** — Local MLflow experiment tracking integrated into `ModelTrainerService`, run comparison, active model governance.
6. **Phase 5: Model Drift Monitoring** — Feature PSI/KS drift checks, prediction shift monitoring, actual vs predicted evaluation, monitoring APIs.
7. **Phase 6: Automated Testing** — Jest + Supertest unit/integration tests (NestJS), expanded Pytest suite (Python AI service), React/Vitest component tests (Next.js), E2E suite expansion.
8. **Phase 7: Security Improvements** — `helmet`, `@nestjs/throttler` rate limiting, strict `RolesGuard`, DTO hardening, safe error responses, secret hygiene & `.env.example` audit.
9. **Phase 8: Docker & Docker Compose** — Optional production-oriented `Dockerfile`s (`web`, `api`, `ai-service`), `.dockerignore`, `docker-compose.yml` (isolated Postgres/Redis/MLflow/Prometheus/Grafana containers that never touch local Level 3/4 host DBs).
10. **Phase 9: CI/CD Pipeline** — Free GitHub Actions workflow under `.github/workflows/ci.yml` for lint, typecheck, build, and isolated tests.
11. **Phase 10: Application Monitoring & Logging** — Structured JSON logs with redaction, Prometheus metrics endpoints (`/api/metrics`, `/metrics`), `monitoring/prometheus.yml`, health diagnostics.
12. **Phase 11: Frontend Improvements** — Build `/risk`, `/assistant`, `/monitoring` UI pages, loading/empty/error states, responsive layout, reuse existing design tokens.
13. **Phase 12: Documentation & Final Verification** — Complete all 10 Level 4 guides in `docs/`, full test pass verification, final completion report.

---

## 8. Risks, Limitations & Mitigations

| Risk / Limitation | Impact | Mitigation Strategy |
|---|---|---|
| **Sample Historical Window Size** | 15 stocks currently have ~65 days of historical candles each (`975` rows). Statistical metrics like Beta and 99% VaR need enough observations and a clear benchmark. | Clearly display the exact sample window (e.g., 65 trading days), construct an equal-weighted market proxy benchmark if NIFTY index history isn't stored in `historical_prices`, document assumptions, and surface `INSUFFICIENT_DATA` states below 20 days. |
| **CPU-Only Local RAG LLM** | Running large 7B+ LLMs on CPU can be slow or exceed RAM. | Use lightweight local `sentence-transformers` (`all-MiniLM-L6-v2`) + compact Hugging Face model or deterministic retrieval-grounded synthesis fallback, ensuring sub-second zero-cost responses. |
| **PostgreSQL 16 Schema Ownership** | `stocksense_level4_db` is currently owned by `postgres`, blocking `stocksense_user`. | Explicitly transfer `stocksense_level4_db` & `public` schema ownership to `stocksense_user` before `pg_restore` and Prisma migrations. |
| **No `prisma migrate` History Yet** | Levels 1–3 used `prisma db push`, so `_prisma_migrations` does not exist. | Create baseline migration `0001_level3_baseline` via `prisma migrate resolve --applied` on `stocksense_level4_db` before adding Level 4 migrations (`prisma migrate dev`). |
| **Live Market Data Restrictions** | Zero-cost policy prohibits paid market feeds. | Continue transparent `isSampleData: true` indicators and explicit "Educational research information, not financial advice" disclaimers. |
