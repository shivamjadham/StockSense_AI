# StockSense AI — Python Machine Learning Service

This service powers the advanced machine learning, predictive modeling, financial news sentiment, and SHAP explainability capabilities for **StockSense AI Level 3**.

---

## 🛠️ Technology Stack

- **Framework:** FastAPI with Uvicorn
- **Tabular Modeling:** Scikit-learn (Linear Regression, Random Forest), XGBoost Regressor
- **Explainability:** SHAP (SHapley Additive exPlanations) TreeExplainer
- **NLP Sentiment:** FinBERT (`ProsusAI/finbert`) with financial domain rule-engine fallback
- **Data & Time Series:** Pandas, NumPy
- **Persistence:** PostgreSQL 16 (`stocksense_level3_db`) + Joblib serialized models

---

## 🚀 Running the Service

### 1. Activate Virtual Environment
```bash
source ai-service/.venv/bin/activate
```

### 2. Start Service with Uvicorn
```bash
cd ai-service
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

- **API Root:** `http://localhost:8001/api/v1`
- **Interactive Swagger Docs:** `http://localhost:8001/docs`
- **Health Endpoint:** `http://localhost:8001/api/v1/health`

---

## 🧪 Running Unit Tests
```bash
cd ai-service
pytest tests/
```
