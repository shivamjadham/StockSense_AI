# StockSense AI — Level 3: Advanced AI/ML Indian Stock Market Research Platform

> **StockSense AI** is a professional, institutional-grade stock market research platform focused on Indian equities (NSE & BSE). Level 3 introduces an end-to-end Python AI/ML microservice providing next-day stock price predictions with machine learning ensembles (Linear Regression, Random Forest, XGBoost), model evaluation metrics (MAE, RMSE, $R^2$, Directional Accuracy %), Natural Language Processing sentiment analysis via FinBERT (`ProsusAI/finbert`), multi-factor research recommendation synthesis, and game-theoretic explainable AI via SHAP (SHapley Additive exPlanations).

---

## 📑 Table of Contents

- [Level 3 Architecture & Highlights](#level-3-architecture--highlights)
- [Strict Zero-Cost Requirement](#strict-zero-cost-requirement)
- [Technology Stack](#technology-stack)
- [Database Isolation & Safety](#database-isolation--safety)
- [Service Port Allocation](#service-port-allocation)
- [Installation & Startup Commands](#installation--startup-commands)
- [Automated Verification Suite (48 Tests)](#automated-verification-suite-48-tests)
- [Complete Documentation Suite](#complete-documentation-suite)

---

## 🌟 Level 3 Architecture & Highlights

```mermaid
flowchart TD
    subgraph Client ["Client Browser"]
        Web["Next.js 14 Frontend (Port 3000)"]
    end

    subgraph Gateway ["API Gateway"]
        Nest["NestJS Backend (Port 8000)"]
        Queue["BullMQ & Redis 7 (Port 6379)"]
    end

    subgraph AIML ["AI/ML Microservice"]
        FastAPI["Python FastAPI Microservice (Port 8001)"]
        ML["XGBoost / Random Forest / Linear Regression"]
        NLP["FinBERT Sentiment Classifier"]
        XAI["SHAP TreeExplainer"]
    end

    subgraph Storage ["Database Layer"]
        DB[("PostgreSQL 16: stocksense_level3_db (Port 5432)")]
    end

    Web -->|HTTP / WebSocket| Nest
    Nest --> Queue
    Nest -->|HTTP / REST| FastAPI
    FastAPI --> ML
    FastAPI --> NLP
    FastAPI --> XAI
    Nest --> DB
    FastAPI --> DB
```

1. **Multi-Model Predictive Regression:**
   - **Linear Regression Baseline:** Fast, convex baseline ($R^2 = 0.999$, DirAcc = 85.5%).
   - **Random Forest Regressor:** 100-tree ensemble with bagging for threshold interactions ($R^2 = 0.991$).
   - **XGBoost Regressor:** 120-estimator gradient boosted trees with regularization ($R^2 = 0.997$, DirAcc = 69.1%).
2. **Next-Day Price Predictions with Confidence Intervals:**
   - Evaluates next-session projected close price.
   - Calculates 95% confidence intervals ($\pm 1.96 \times \text{RMSE}$).
   - Indicates predicted percentage return and price direction (`UP`, `DOWN`, `FLAT`).
3. **FinBERT Financial News Sentiment:**
   - Uses domain-adapted transformer (`ProsusAI/finbert`) with expert financial lexicon fallback for instant zero-cost local execution.
   - Computes normalized compound sentiment scores between $-1.0$ and $+1.0$.
4. **Multi-Factor AI Recommendation Engine:**
   - Transparently synthesizes Technical Momentum (40%), ML Prediction (40%), and News Sentiment (20%).
   - Generates educational research stances: `BULLISH`, `BEARISH`, or `NEUTRAL` with confidence metrics.
5. **SHAP Feature Explainability (XAI):**
   - Implements game-theoretic `TreeExplainer` Shapley values.
   - Decomposes every prediction into baseline expected value plus ranked positive and negative feature contributions.
6. **Frontend AI Views:**
   - `/ai-predictions`: Interactive model selection, predictions, confidence intervals, multi-factor stance, and SHAP horizontal attribution bars.
   - `/ai-sentiment`: Live headline classifier, catalog sentiment breakdown, and market mood distribution.

---

## 💰 Strict Zero-Cost Requirement

- **Zero Paid APIs:** No subscriptions (no OpenAI API, Anthropic API, or paid Bloomberg/Refinitiv).
- **Zero Cloud GPU Costs:** All models, inferences, and NLP run efficiently on local Ubuntu CPU.
- **Local Linux Native Processes:** **No Docker or Docker Compose** in Level 3.
- **Transparency:** Development sample data is explicitly marked with UI badges (`Sample Data`).

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide React, Recharts, TradingView Lightweight Charts, Socket.IO Client |
| **API Gateway** | NestJS 10, TypeScript, Prisma ORM 5, Passport.js JWT, bcryptjs, Swagger OpenAPI |
| **AI Microservice** | Python 3.12, FastAPI, Uvicorn, Scikit-Learn 1.9, XGBoost 2.0.3, SHAP 0.54, PyTorch CPU, Hugging Face Transformers |
| **Primary Database** | PostgreSQL 16 (`stocksense_level3_db` with 17 relational tables) |
| **Message Broker** | Redis 7 (`redis://localhost:6379`) |

---

## 🔒 Database Isolation & Safety

| Database | Role | Status |
|---|---|---|
| `stocksense_db` | Source Level 1 & 2 Database | **STRICTLY READ-ONLY / UNTOUCHED** (11 tables, 1,044 records) |
| `stocksense_level3_db` | Target Level 3 Database | **ACTIVE TARGET** (17 tables, models, predictions, sentiments) |

The backup directory `/home/developer/Desktop/AI_Stock_Platform (Copy)` remains 100% untouched.

---

## 🔌 Service Port Allocation

| Service | Technology | Port | Access URL |
|---|---|---|---|
| **Frontend** | Next.js App Router | `3000` | `http://localhost:3000` |
| **API Gateway** | NestJS | `8000` | `http://localhost:8000/api` |
| **Swagger Docs** | NestJS Swagger | `8000` | `http://localhost:8000/api/docs` |
| **AI Microservice** | Python FastAPI | `8001` | `http://localhost:8001/api/v1` |
| **FastAPI Swagger** | FastAPI OpenAPI | `8001` | `http://localhost:8001/docs` |
| **Database** | PostgreSQL | `5432` | `postgresql://localhost:5432/stocksense_level3_db` |
| **Cache & Queue** | Redis Server | `6379` | `redis://localhost:6379` |

---

## 🚀 Installation & Startup Commands

### 1. Start Services
```bash
# Terminal 1: Python AI Microservice (Port 8001)
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001

# Terminal 2: NestJS API Gateway (Port 8000)
cd /home/developer/Desktop/AI_Stock_Platform
npm run dev:api

# Terminal 3: Next.js Frontend (Port 3000)
cd /home/developer/Desktop/AI_Stock_Platform
npm run dev:web
```

### 2. Execute Model Training Pipeline (CLI)
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/python -c "from app.services.model_trainer import ModelTrainerService; ModelTrainerService().train_all_models()"
PYTHONPATH=. .venv/bin/python -c "from app.services.sentiment_service import SentimentService; SentimentService().analyze_all_database_news()"
```

---

## 🧪 Automated Verification Suite (48 Tests)

Execute the complete End-to-End automated test suite across all 11 phases:

```bash
cd /home/developer/Desktop/AI_Stock_Platform
npm test
```

### Verification Results
```
====================================================
📊 LEVEL 1, LEVEL 2 & LEVEL 3 TEST EXECUTION SUMMARY:
Total Tests Executed: 48
Passed: 48
Failed: 0
====================================================

🎉 ALL 48 LEVEL 1, 2 & 3 TESTS PASSED PERFECTLY!
```

---

## 📚 Complete Documentation Suite

All detailed architectural, mathematical, and implementation documentation is available in `docs/`:

1. [Architecture Overview](file:///home/developer/Desktop/AI_Stock_Platform/docs/ARCHITECTURE.md)
2. [AI/ML Microservice Architecture](file:///home/developer/Desktop/AI_Stock_Platform/docs/AI_ML_ARCHITECTURE.md)
3. [AI/ML Implementation Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/AI_ML_IMPLEMENTATION_GUIDE.md)
4. [Data Preprocessing & Leakage Prevention](file:///home/developer/Desktop/AI_Stock_Platform/docs/DATA_PREPROCESSING_GUIDE.md)
5. [Feature Engineering Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/FEATURE_ENGINEERING_GUIDE.md)
6. [Model Training Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/MODEL_TRAINING_GUIDE.md)
7. [Model Evaluation & Metrics Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/MODEL_EVALUATION_GUIDE.md)
8. [FinBERT Sentiment Analysis Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/FINBERT_SENTIMENT_GUIDE.md)
9. [Recommendation Engine Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/RECOMMENDATION_ENGINE_GUIDE.md)
10. [SHAP Explainability Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/SHAP_EXPLAINABILITY_GUIDE.md)
11. [API Documentation (Level 1, 2 & 3)](file:///home/developer/Desktop/AI_Stock_Platform/docs/API_DOCUMENTATION.md)
12. [Educational Learning Guide](file:///home/developer/Desktop/AI_Stock_Platform/docs/LEARNING_GUIDE.md)
13. [Database Design](file:///home/developer/Desktop/AI_Stock_Platform/docs/DATABASE_DESIGN.md)
14. [Level 3 Database Migration & Parity](file:///home/developer/Desktop/AI_Stock_Platform/docs/LEVEL_3_DATABASE_BACKUP_AND_MIGRATION.md)
15. [Level 3 Database Changes & Prisma Models](file:///home/developer/Desktop/AI_Stock_Platform/docs/LEVEL_3_DATABASE_CHANGES.md)
16. [Level 3 Complete Implementation Report](file:///home/developer/Desktop/AI_Stock_Platform/docs/LEVEL_3_COMPLETE_IMPLEMENTATION_REPORT.md)
