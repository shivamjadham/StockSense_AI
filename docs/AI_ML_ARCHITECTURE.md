# StockSense AI — Level 3: AI/ML Architecture

This document specifies the system architecture for **Level 3: Advanced AI/ML Implementation** of StockSense AI.

---

## 1. High-Level Architecture Overview

StockSense AI Level 3 extends the existing full-stack architecture with a dedicated **Python AI Service (FastAPI)** designed for high-performance machine learning inference, model training, financial feature engineering, FinBERT sentiment analysis, and SHAP explainability.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Port 3000)"]
        Browser["User Web Browser"]
        NextApp["Next.js 14 App Router"]
        AiDashboard["AI/ML Dashboard (/ai-predictions)"]
        SentimentUI["News Sentiment UI (/ai-sentiment)"]
        ExplainUI["SHAP Explainability Views"]
        
        Browser --> NextApp
        NextApp --> AiDashboard & SentimentUI & ExplainUI
    end

    subgraph NestLayer ["API Gateway & Core Backend (Port 8000)"]
        NestApp["NestJS Core Application"]
        JwtGuard["Passport JWT Authentication"]
        AiModule["AiPredictionModule (NestJS)"]
        StocksModule["Stocks & Historical Data Module"]
        PortfoliosModule["Virtual Portfolio Module"]
        QueueService["BullMQ Queue Service"]
        
        NextApp -- "HTTP REST + JWT Bearer" --> NestApp
        NestApp --> JwtGuard
        JwtGuard --> AiModule
        AiModule <--> StocksModule
    end

    subgraph PythonLayer ["Python AI/ML Service (Port 8001)"]
        FastAPI["FastAPI Application (ai-service)"]
        
        subgraph Pipeline ["AI/ML Subsystems"]
            Preprocessor["Data Preprocessing & Validation"]
            FeatureEngine["Feature Engineering (Technical + Lags)"]
            Predictor["Price Prediction Models (LR, RF, XGBoost)"]
            Evaluator["Model Evaluator (MAE, RMSE, R², DirAcc)"]
            SentimentEngine["FinBERT Sentiment Classifier"]
            Recommender["Multi-Factor Recommendation Engine"]
            ShapExplainer["SHAP TreeExplainer & Feature Attribution"]
        end
        
        FastAPI --> Preprocessor --> FeatureEngine --> Predictor --> Evaluator
        FastAPI --> SentimentEngine
        FastAPI --> Recommender
        Predictor --> ShapExplainer
    end

    subgraph AsyncLayer ["Background Workers & Cache (Port 6379)"]
        Redis["Local Redis Server"]
        BullQueue["BullMQ ('stocksense-market-queue')"]
        BullWorker["BullMQ Worker (Concur: 2)"]
        
        QueueService <--> BullQueue
        BullQueue <--> Redis
        BullWorker <--> Redis
        BullWorker -- "Async Training / Inferences" --> FastAPI
    end

    subgraph DataLayer ["Persistence Layer (Port 5432)"]
        Postgres["PostgreSQL 16 (stocksense_level3_db)
        - 17 Relational Tables:
          stocks, historical_prices, financial_news,
          ml_models, model_evaluations, stock_predictions,
          news_sentiments, ai_recommendations, shap_explanations..."]
        ModelStore["Local Model Artifacts Directory
        (ai-service/models/*.joblib)"]
    end

    AiModule -- "Internal HTTP / JSON (Port 8001)" --> FastAPI
    NestApp --> Postgres
    FastAPI -- "Direct Read / Feature Extract" --> Postgres
    Predictor <--> ModelStore
```

---

## 2. Why a Dedicated Python FastAPI Service?

A frequent architectural question in full-stack applications is:  
*Why create a separate Python service instead of putting all ML logic inside the existing NestJS backend?*

### Key Technical Reasons:

1. **Ecosystem & Library Maturity:**
   - Machine learning, statistical modeling, and natural language processing libraries (`scikit-learn`, `xgboost`, `pandas`, `numpy`, `huggingface transformers`, `shap`) are native to Python.
   - Node.js machine learning libraries (such as TensorFlow.js or ONNX wrappers) lack the mature feature engineering, cross-validation, and explainability capabilities of `scikit-learn` and `SHAP`.

2. **Computational Isolation & Non-Blocking I/O:**
   - Node.js runs on a single-threaded event loop designed for high-concurrency asynchronous I/O (handling thousands of web requests, WebSocket broadcasts, and database queries).
   - Machine learning inference and model training are CPU-bound, vectorized mathematical computations. Running complex matrix multiplications in Node.js would freeze the event loop, causing API timeouts and WebSocket disconnections for all active users.
   - By running FastAPI via Uvicorn as a separate process on port 8001, CPU-heavy tasks are completely isolated from the web request pipeline.

3. **Memory Management & Vectorization:**
   - Python's `numpy` and `pandas` execute computations in low-level C and Fortran arrays with continuous memory buffers, running 10x to 50x faster than JavaScript object arrays for time-series computations.

4. **Security & Application Boundary:**
   - NestJS serves as the external API Gateway facing the public internet and frontend clients, handling JWT authentication, rate limiting, and CORS.
   - FastAPI is an internal service communicating securely with NestJS over a private local network interface (`http://localhost:8001`).

---

## 3. Communication Contract: Next.js -> NestJS -> FastAPI

### Flow 1: Synchronous Prediction & Inference
1. **Frontend Request:** User navigates to a stock details page or AI Prediction Dashboard and requests the next-day price projection for `RELIANCE`.
2. **NestJS Boundary:**
   - Client sends `GET /api/ai/predictions/:stockId` with JWT bearer token.
   - `JwtAuthGuard` authenticates the user.
   - `AiPredictionService` checks `stocksense_level3_db` for a recent valid prediction.
   - If a cached/recent prediction exists, it is returned immediately ($O(1)$ response time).
   - If not, NestJS dispatches an HTTP request to `http://localhost:8001/api/v1/predict` with stock historical data.
3. **FastAPI Processing:**
   - Validates request payload using Pydantic schemas.
   - Computes features (SMA, EMA, RSI, MACD, Bollinger Bands, lag returns).
   - Loads the active `.joblib` model artifact (`XGBoost` or `Random Forest`).
   - Generates predicted closing price and confidence interval.
   - Computes SHAP feature importance values for the prediction.
   - Returns JSON response to NestJS.
4. **Persistence & Return:**
   - NestJS persists the result to `stock_predictions` and `shap_explanations` in `stocksense_level3_db`.
   - Returns typed response to Next.js frontend for rendering.

### Flow 2: Asynchronous Model Training via BullMQ
1. **Trigger:** An administrator or cron trigger calls `POST /api/ai/train-all`.
2. **NestJS Queue:** Enqueues a `train-models` job into BullMQ (`stocksense-market-queue`).
3. **BullMQ Worker:** Asynchronously calls FastAPI endpoint `POST /api/v1/train`.
4. **FastAPI Training:**
   - Pulls 65+ trading days of historical data from `stocksense_level3_db`.
   - Performs chronological train/test split (80% train, 20% test).
   - Trains Linear Regression baseline, Random Forest, and XGBoost.
   - Computes MAE, RMSE, and $R^2$ scores.
   - Saves serialized model weights to `ai-service/models/*.joblib`.
   - Records evaluation metrics to `model_evaluations` in the database.
5. **Completion Notification:** Worker emits a notification to active users via `MarketGateway` WebSocket stream.

---

## 4. Hardware & Resource Budget (Zero-Cost Compliance)

All components run locally on your Ubuntu machine with zero cloud GPU expenses:

| Component | Technology | Approximate RAM | Approximate Disk | CPU Utilization |
| :--- | :--- | :--- | :--- | :--- |
| **FastAPI Core** | Python 3.12, Uvicorn | ~150 MB | ~100 MB (virtualenv) | Very Low (< 2%) |
| **Tabular ML Models** | Scikit-learn, XGBoost | ~250 MB | ~50 MB (serialized models) | Low (burst during training) |
| **SHAP Explainer** | `shap.TreeExplainer` | ~200 MB | ~30 MB | Moderate |
| **FinBERT NLP** | `ProsusAI/finbert` (quantized/CPU) | ~800 MB - 1.2 GB | ~440 MB (PyTorch weights) | Moderate during batch text inference |
| **Total Python AI Service** | | **~1.5 GB - 2.0 GB** | **~1.0 GB total** | Well within available 13 GB RAM |

---

## 5. Directory Structure of the Python AI Service

```text
ai-service/
├── app/
│   ├── main.py                     # FastAPI application entrypoint & CORS
│   ├── config.py                   # Environment settings & model paths
│   ├── api/
│   │   ├── v1/
│   │   │   ├── api.py              # APIRouter aggregating all sub-routes
│   │   │   ├── health.py           # Health & system diagnostics endpoint
│   │   │   ├── predictions.py      # Price prediction inference endpoints
│   │   │   ├── training.py         # Model training & evaluation endpoints
│   │   │   ├── sentiment.py        # FinBERT news sentiment analysis
│   │   │   ├── recommendations.py  # Multi-factor stock research recommendations
│   │   │   └── explainability.py   # SHAP values and feature importance
│   ├── core/
│   │   ├── logging.py              # Structured logging configuration
│   │   └── exceptions.py           # Custom domain exception handlers
│   ├── schemas/
│   │   ├── prediction.py           # Pydantic schemas for requests/responses
│   │   ├── evaluation.py           # Model metrics schemas
│   │   ├── sentiment.py            # Sentiment analysis schemas
│   │   └── recommendation.py       # Recommendation schemas
│   ├── services/
│   │   ├── data_preprocessor.py    # Data cleaning, validation, chronological split
│   │   ├── feature_engineering.py  # Technical indicator math & lag features
│   │   ├── model_trainer.py        # Model training & Joblib serialization
│   │   ├── model_evaluator.py      # MAE, RMSE, R², directional accuracy
│   │   ├── predictor_service.py    # Multi-model inference engine
│   │   ├── sentiment_service.py    # Local FinBERT model loader & pipeline
│   │   ├── recommendation_service.py # Synthesis of technical, ML, and news factors
│   │   └── shap_service.py         # SHAP TreeExplainer & feature attribution
│   └── models/                     # Directory for persisted .joblib artifacts
├── tests/                          # Pytest unit and integration test suite
├── requirements.txt                # Pinned stable Python dependencies
├── .env.example                    # Template environment variables
└── README.md                       # Service documentation and execution instructions
```
