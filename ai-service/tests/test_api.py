import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "memory" in data
    assert "python_version" in data

def test_list_models_endpoint():
    response = client.get("/api/v1/ai/models")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 3
    model_names = [m["name"] for m in data]
    assert "Linear Regression Baseline" in model_names
    assert "Random Forest Regressor" in model_names
    assert "XGBoost Regressor" in model_names

def test_sentiment_analysis_single():
    payload = {
        "text": "Larsen & Toubro wins massive ₹5000 crore green infrastructure contract.",
        "stock_symbol": "LT"
    }
    response = client.post("/api/v1/ai/sentiment/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["sentiment"] == "POSITIVE"
    assert data["compound_score"] > 0
    assert data["stock_symbol"] == "LT"

def test_sentiment_analysis_negative():
    payload = {
        "text": "Company reports sharp 45% decline in quarterly net profit amid heavy losses.",
        "stock_symbol": "TEST"
    }
    response = client.post("/api/v1/ai/sentiment/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["sentiment"] == "NEGATIVE"
    assert data["compound_score"] < 0

def test_sentiment_news_list():
    response = client.get("/api/v1/ai/sentiment/news")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1

def test_stock_prediction_and_explainability():
    # Fetch a valid stock from the database or models
    predict_payload = {
        "symbol": "RELIANCE",
        "model_name": "XGBoost Regressor"
    }
    pred_res = client.post("/api/v1/ai/predict", json=predict_payload)
    assert pred_res.status_code == 200
    pred_data = pred_res.json()
    assert pred_data["symbol"] == "RELIANCE"
    assert pred_data["predicted_price"] > 0
    assert pred_data["direction"] in ["UP", "DOWN", "FLAT"]
    assert "confidence_lower" in pred_data
    assert "confidence_upper" in pred_data
    stock_id = pred_data["stock_id"]

    # Test recommendation
    rec_res = client.get(f"/api/v1/ai/recommend/{stock_id}")
    assert rec_res.status_code == 200
    rec_data = rec_res.json()
    assert rec_data["classification"] in ["BULLISH", "BEARISH", "NEUTRAL", "INSUFFICIENT_DATA"]
    assert "confidence_score" in rec_data
    assert "technical_factors" in rec_data

    # Test SHAP explainability
    shap_res = client.get(f"/api/v1/ai/explain/{stock_id}")
    assert shap_res.status_code == 200
    shap_data = shap_res.json()
    assert shap_data["symbol"] == "RELIANCE"
    assert "base_value" in shap_data
    assert "top_contributors" in shap_data
    assert len(shap_data["top_contributors"]) > 0
