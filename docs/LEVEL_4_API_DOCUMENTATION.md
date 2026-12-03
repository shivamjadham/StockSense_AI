# StockSense AI — Level 4 API Documentation

Base URL: `http://localhost:8000/api` | Swagger UI: `http://localhost:8000/api/docs`

---

## 1. Risk Management Endpoints

### `GET /api/risk/stock/:stockId?days=90`
Computes quantitative risk metrics from historical sample prices.
- **Response (`200 OK`):**
  - `annualized_volatility_pct`, `historical_volatility_daily_pct`, `max_drawdown_pct`, `sharpe_ratio` (vs 6.5% RBI risk-free rate proxy), `beta` (vs equal-weighted sample market proxy), `var_95_daily_pct`, `var_99_daily_pct`, `risk_level` (`LOW` | `MEDIUM` | `HIGH` | `INSUFFICIENT_DATA`), `assumptions`, `disclaimer`.

### `GET /api/risk/portfolio?days=90` *(JWT Required)*
Analyzes authenticated user's virtual portfolio concentration (HHI), diversification score, weighted volatility, 1-day 95% VaR, and inverse-volatility position sizing notes.

---

## 2. AI Research Assistant (RAG) Endpoints *(JWT Required)*

### `POST /api/assistant/ask`
- **Body:** `{ "question": "Why is RELIANCE classified as Bullish?", "stockId": "optional-uuid" }`
- **Response (`200 OK`):**
  - `answer`, `stored_facts`, `model_explanation`, `unavailable_information`, `sources_used` (`source_type`, `source_id`, `symbol`, `title`, `snippet`, `similarity_score`), `generation_mode` (`RETRIEVAL_SYNTHESIS` | `LOCAL_OLLAMA`).

### `GET /api/assistant/history`
Returns query history strictly filtered to the authenticated user (`WHERE userId = currentUser.id`).

### `POST /api/assistant/reindex`
Rebuilds local TF-IDF/LSA vector embeddings in `rag_documents`.

---

## 3. MLflow & Model Drift Monitoring Endpoints

### `GET /api/ai/experiments`
Returns local MLflow run records with parameters, MAE, MSE, RMSE, R², Directional Accuracy, and `isActiveProduction` badge.

### `POST /api/ai/models/:modelId/activate` *(JWT + ADMIN Role Required)*
Promotes a model version as the active production model. Returns `403 Forbidden` for `USER` accounts.

### `GET /api/ai/drift?limit=20`
Lists historical feature drift & performance monitoring reports.

### `POST /api/ai/drift/check?model=XGBoost%20Regressor` *(JWT Required)*
Triggers live Population Stability Index (PSI) + Kolmogorov-Smirnov (KS) distribution check and realized RMSE evaluation.

---

## 4. Observability & Health Endpoints

### `GET /api/health`
Public liveness check returning `status`, `database`, `version`.

### `GET /api/health/detailed` *(JWT Required)*
Returns database latency & `currentDatabase`, Redis & BullMQ job counts, FastAPI AI latency/memory, HTTP request/error counters, and sanitized recent errors.

### `GET /api/metrics`
Exposes Prometheus metrics (`stocksense_api_up`, `stocksense_db_connected`, `stocksense_redis_connected`, `stocksense_ai_service_up`, `stocksense_http_requests_total`, `stocksense_http_errors_total`).
