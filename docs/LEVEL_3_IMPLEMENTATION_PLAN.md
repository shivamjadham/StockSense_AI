# StockSense AI — Level 3 Implementation Plan & Roadmap

This document outlines the step-by-step implementation plan for **Level 3: Advanced AI/ML Implementation**.

---

## 📊 Phase Roadmap & Tracking

| Phase | Phase Name | Scope & Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Analysis & AI/ML Architecture | Database cloning, schema expansion, `AI_ML_ARCHITECTURE.md`, `LEVEL_3_IMPLEMENTATION_PLAN.md` | ✅ Done |
| **Phase 2** | Python & FastAPI AI Service | Modular FastAPI app (`ai-service`), Pydantic schemas, health endpoint, unit tests | ⏳ In Progress |
| **Phase 3** | Market Data Preprocessing | Clean historical OHLCV data from `stocksense_level3_db`, chronological splits, validation | ⏳ Pending |
| **Phase 4** | Feature Engineering | Technical indicators (SMA, EMA, RSI, MACD, Bollinger Bands), volatility, lags, momentum | ⏳ Pending |
| **Phase 5** | Stock Price Prediction Models | Baseline Linear Regression, Random Forest, XGBoost, model versioning with Joblib | ⏳ Pending |
| **Phase 6** | Model Evaluation | MAE, MSE, RMSE, $R^2$, Directional Accuracy, walk-forward test evaluation reports | ⏳ Pending |
| **Phase 7** | Financial News Sentiment Analysis | FinBERT local inference, positive/negative/neutral scoring, compound index | ⏳ Pending |
| **Phase 8** | AI Recommendation Engine | Multi-factor research engine (Technical + ML Prediction + Sentiment) | ⏳ Pending |
| **Phase 9** | SHAP Explainability | TreeExplainer, feature importance ranking, waterfall/bar visualization data | ⏳ Pending |
| **Phase 10**| NestJS & FastAPI Integration | NestJS `AiModule`, secure service-to-service communication, error handling, caching | ⏳ Pending |
| **Phase 11**| Database Integration | Full ORM integration with `stocksense_level3_db`, persistence of predictions and metrics | ⏳ Pending |
| **Phase 12**| Frontend AI/ML Dashboard | Next.js interactive views: `/ai-predictions`, `/ai-sentiment`, SHAP chart visualizations | ⏳ Pending |
| **Phase 13**| Testing & Verification | Python unit tests, NestJS integration tests, full automated E2E test verification | ⏳ Pending |

---

## 🛠️ Detailed Phase Deliverables

### Phase 2: Python AI Service Setup (`ai-service/`)
- Setup Python virtual environment (`ai-service/.venv`).
- Create `ai-service/requirements.txt` with pinned dependencies: `fastapi`, `uvicorn`, `pydantic`, `scikit-learn`, `xgboost`, `pandas`, `numpy`, `joblib`, `transformers`, `torch`, `shap`, `httpx`, `pytest`.
- Implement `app/main.py` with CORS, structured logging, global exception handling, and `/health`.

### Phase 3: Market Data Preprocessing
- Implement `DataPreprocessor` class.
- Read daily OHLCV candles from PostgreSQL `stocksense_level3_db` for all 15 Indian stocks.
- Handle missing values (forward fill / linear interpolation), remove anomalies, enforce date ordering.
- Prepare chronological train/validation/test splits (avoiding future data leakage).

### Phase 4: Feature Engineering
- Implement `FeatureEngineeringService` producing 15+ quantitative indicators:
  - Moving Averages: SMA(10, 20, 50), EMA(12, 26)
  - Momentum: RSI(14), MACD(12, 26, 9), MACD Signal, MACD Histogram
  - Volatility: Bollinger Bands Upper/Lower/Width, 10-day Rolling Volatility
  - Volume: Volume Moving Average, Volume Ratio
  - Lag Features: Price returns over 1, 2, 3, and 5 trading days.

### Phase 5 & 6: Prediction Models & Evaluation
- Implement training pipeline for:
  1. **Linear Regression (Baseline)**
  2. **Random Forest Regressor (Ensemble)**
  3. **XGBoost Regressor (Gradient Boosted Trees)**
- Compute regression metrics: MAE, MSE, RMSE, $R^2$, and Directional Accuracy.
- Serialize trained models using `joblib` into `ai-service/models/*.joblib`.
- Record metadata and evaluations in database tables `ml_models` and `model_evaluations`.

### Phase 7: Financial News Sentiment Analysis (FinBERT)
- Download and initialize `ProsusAI/finbert` locally via Hugging Face `transformers` and `torch` (CPU mode).
- Classify news headlines into Positive, Negative, and Neutral with softmax probabilities.
- Compute normalized compound score: $\text{Compound} = \text{Positive} - \text{Negative}$.
- Link sentiments to stock tickers and persist in `news_sentiments`.

### Phase 8: AI Recommendation Engine
- Synthesize technical indicators, ML price trajectory, and news sentiment into a transparent composite score:
  - Technical momentum score (35% weight)
  - ML predicted return score (40% weight)
  - News sentiment score (25% weight)
- Assign research classification: `BULLISH`, `BEARISH`, `NEUTRAL`, or `INSUFFICIENT_DATA`.
- Provide explainable factor breakdowns and risk assessments.

### Phase 9: Model Explainability with SHAP
- Integrate `shap.TreeExplainer` on Random Forest and XGBoost models.
- Compute base value $E[f(x)]$ and feature-level SHAP values $\phi_i$.
- Rank top positive and negative contributors for every prediction.
- Provide structured data for frontend bar charts.

### Phase 10 & 11: Backend Integration & Persistence
- Build NestJS `AiModule` (`ai.controller.ts`, `ai.service.ts`) proxying requests to FastAPI port 8001.
- Authenticate requests via JWT; rate limit external calls.
- Persist inference results to `stocksense_level3_db`.

### Phase 12: Next.js Frontend AI Dashboard
- Build `/ai-predictions` page: stock selector, predicted vs actual price comparison, confidence intervals, and SHAP feature importance breakdown.
- Build `/ai-sentiment` page: news sentiment timeline, sentiment distribution pie/bar charts, and stock-specific sentiment scores.
- Build AI Recommendation cards on stock detail pages (`/stocks/[id]`).

### Phase 13: Testing & Complete Documentation
- Python unit tests (`pytest`).
- E2E full-stack verification test script.
- Complete documentation suite (all 14 required guides in `docs/`).
