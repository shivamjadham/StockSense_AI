# StockSense AI — Level 3 AI/ML Implementation Guide

## 1. Overview
The **Level 3 AI/ML Engine** for StockSense AI extends the research platform into institutional-grade predictive analytics and Natural Language Processing. It operates as an independent Python FastAPI microservice (`ai-service`) interacting with the NestJS backend and PostgreSQL database (`stocksense_level3_db`).

```mermaid
flowchart TD
    subgraph Frontend ["Next.js Frontend (Port 3000)"]
        UI_Pred["/ai-predictions"]
        UI_Sent["/ai-sentiment"]
    end

    subgraph API_Gateway ["NestJS API Gateway (Port 8000)"]
        AiController["AiController (/api/ai/*)"]
        AiService["AiService (HTTP Client & DB Cache)"]
    end

    subgraph ML_Microservice ["Python FastAPI Microservice (Port 8001)"]
        FastAPI_App["FastAPI REST Server"]
        Predictor["PredictorService"]
        Trainer["ModelTrainerService"]
        Sentiment["SentimentService"]
        Recommender["RecommendationService"]
        ShapEngine["ShapExplainabilityService"]
    end

    subgraph Database ["PostgreSQL (stocksense_level3_db)"]
        DB_Stocks[("stocks & historical_prices")]
        DB_Models[("ml_models & evaluations")]
        DB_Preds[("stock_predictions")]
        DB_Sent[("news_sentiments")]
        DB_Recs[("ai_recommendations")]
        DB_Shap[("shap_explanations")]
    end

    UI_Pred -->|REST| AiController
    UI_Sent -->|REST| AiController
    AiController --> AiService
    AiService -->|HTTP/REST| FastAPI_App
    FastAPI_App --> Predictor
    FastAPI_App --> Trainer
    FastAPI_App --> Sentiment
    FastAPI_App --> Recommender
    FastAPI_App --> ShapEngine
    Predictor --> DB_Stocks
    Predictor --> DB_Preds
    Trainer --> DB_Models
    Sentiment --> DB_Sent
    Recommender --> DB_Recs
    ShapEngine --> DB_Shap
```

---

## 2. Directory Structure & Components

```
ai-service/
├── app/
│   ├── api/v1/
│   │   ├── health.py            # Microservice health check & memory diagnostics
│   │   ├── predictions.py       # Next-day price predictions
│   │   ├── training.py          # Multi-model training pipeline trigger & listing
│   │   ├── sentiment.py         # Financial news sentiment classification
│   │   ├── recommendations.py   # Multi-factor research stance synthesis
│   │   ├── explainability.py    # SHAP TreeExplainer feature attributions
│   │   └── api.py               # Main v1 API router
│   ├── core/
│   │   ├── logging.py           # Structured logging
│   │   └── exceptions.py        # Domain exceptions
│   ├── schemas/
│   │   ├── prediction.py        # Pydantic schemas for prediction
│   │   ├── sentiment.py         # Pydantic schemas for sentiment
│   │   ├── recommendation.py   # Pydantic schemas for recommendation
│   │   └── evaluation.py        # Pydantic schemas for metrics & models
│   ├── services/
│   │   ├── data_preprocessor.py # Database query & chronological sorting
│   │   ├── feature_engineering.py# 18 Technical & momentum features
│   │   ├── model_trainer.py     # Linear Regression, Random Forest, XGBoost
│   │   ├── model_evaluator.py   # MAE, MSE, RMSE, R², Directional Accuracy
│   │   ├── predictor_service.py # Inference with 95% confidence intervals
│   │   ├── sentiment_service.py # FinBERT + expert lexicon fallback
│   │   ├── recommendation_service.py # Multi-factor stance scoring
│   │   └── shap_service.py      # SHAP feature attribution engine
│   ├── config.py                # Pydantic settings & DB connection
│   └── main.py                  # FastAPI application entrypoint
├── models/                      # Serialized .joblib artifacts
├── tests/                       # Pytest test suite
├── requirements.txt             # Locked Python dependencies
└── README.md                    # Service-level documentation
```

---

## 3. Microservice Operation & Startup

### Prerequisites
- Python 3.12+
- Local PostgreSQL (`stocksense_level3_db` on port 5432)
- Virtual Environment: `ai-service/.venv`

### Startup Command
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001
```

### Automatic Model Training & Seeding
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/python -c "from app.services.model_trainer import ModelTrainerService; ModelTrainerService().train_all_models()"
PYTHONPATH=. .venv/bin/python -c "from app.services.sentiment_service import SentimentService; SentimentService().analyze_all_database_news()"
```

### Running Pytest
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/pytest tests/ -v
```
