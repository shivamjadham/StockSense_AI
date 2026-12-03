# StockSense AI — Level 4 Architecture Guide

## 1. Purpose in Simple Language
Think of **StockSense AI** like a restaurant with three specialized kitchens working together:
1. **Frontend (`apps/web`, port 3000):** The dining room where investors view charts, ask research questions, and monitor risk.
2. **Backend API Gateway (`apps/api`, port 8000):** The head chef and security guard — checks JWT login badges, limits spam requests, logs every visit, stores user portfolios, and forwards AI/risk jobs.
3. **Python AI Microservice (`ai-service`, port 8001):** The data science lab — runs Scikit-learn, XGBoost, SHAP, risk math, local RAG search, MLflow experiment tracking, and drift detection.

---

## 2. Complete System Diagram

```mermaid
flowchart TD
    User["User Browser"] --> Next["Next.js 14 Frontend (:3000)\n/dashboard, /stocks, /portfolio, /ai-predictions,\n/ai-sentiment, /risk, /assistant, /monitoring"]

    Next -->|"HTTP REST + Helmet + Rate Limit"| Nest["NestJS 10 API Gateway (:8000)\nAuth/JWT/RBAC, RequestLogger, /api/metrics"]
    Next <-->|"WebSocket"| Nest

    Nest -->|"BullMQ Queue"| Redis["Redis 7 (:6379)"]
    Nest -->|"REST API"| FastAPI["Python FastAPI AI Service (:8001)\nRisk, RAG, MLflow, Drift, SHAP, FinBERT, /metrics"]

    FastAPI --> MLflow["Local MLflow Tracking (ai-service/mlruns/)"]
    Nest --> PG4[("PostgreSQL 16 (:5432)\nstocksense_level4_db (23 Tables)")]
    FastAPI --> PG4

    Prom["Prometheus (:9090, Optional)"] -->|Scrapes /api/metrics & /metrics| Nest
    Prom --> FastAPI
    Graf["Grafana (:3001, Optional)"] --> Prom
```

---

## 3. How Requests Flow
1. **Risk Analytics:** Browser calls `GET /api/risk/stock/:id` on NestJS -> NestJS calls FastAPI `/api/v1/risk/stock/:id` -> Python calculates volatility, drawdown, Sharpe, Beta, and VaR from `historical_prices` and caches a snapshot in `risk_analyses`.
2. **AI Research Assistant (RAG):** Browser sends `POST /api/assistant/ask` -> NestJS injects authenticated `userId` -> FastAPI embeds the query with local TF-IDF/LSA vectors, retrieves top matching `rag_documents`, separates Stored Facts vs Model Explanation vs Unavailable Info, logs to `rag_query_logs` scoped to `userId`, and returns citations.
3. **MLOps & Drift:** Training triggers MLflow run logging (`ai-service/mlruns/`) + `mlflow_run_records`. Drift checks compare baseline vs recent feature windows (PSI + KS test) separately from realized prediction RMSE.
