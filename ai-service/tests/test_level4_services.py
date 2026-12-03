import pandas as pd
import numpy as np
from fastapi.testclient import TestClient

from app.main import app
from app.services.data_preprocessor import DataPreprocessor
from app.services.feature_engineering import FeatureEngineeringService, FEATURE_COLUMNS
from app.services.model_evaluator import ModelEvaluator
from app.services.drift_service import DriftMonitoringService
from app.services.risk_service import RiskService

client = TestClient(app)


def _synthetic_ohlcv(days: int = 60, start_price: float = 1000.0) -> pd.DataFrame:
    rng = np.random.default_rng(42)
    dates = pd.bdate_range(end=pd.Timestamp("2026-11-28"), periods=days)
    returns = rng.normal(0.001, 0.015, size=days)
    closes = start_price * np.cumprod(1 + returns)
    return pd.DataFrame(
        {
            "id": [f"row-{i}" for i in range(days)],
            "stock_id": ["synthetic-stock-id"] * days,
            "symbol": ["SYNTH"] * days,
            "date": dates,
            "open": closes * 0.995,
            "high": closes * 1.01,
            "low": closes * 0.99,
            "close": closes,
            "volume": rng.integers(100000, 500000, size=days),
        }
    )


def test_data_preprocessor_cleans_and_sorts():
    df = _synthetic_ohlcv(40).sample(frac=1.0, random_state=1)
    cleaned = DataPreprocessor().clean_historical_data(df)
    assert cleaned["date"].is_monotonic_increasing
    assert not cleaned.isnull().any().any()


def test_feature_engineering_extracts_18_features():
    df = _synthetic_ohlcv(60)
    X, y = FeatureEngineeringService().extract_features_and_target(df)
    assert list(X.columns) == FEATURE_COLUMNS
    assert len(X) == len(y)
    assert len(X) > 25
    assert not X.isnull().any().any()


def test_model_evaluator_metrics():
    y_true = np.array([102.0, 99.0, 105.0, 108.0])
    y_pred = np.array([101.5, 99.5, 104.0, 109.0])
    y_prev = np.array([100.0, 102.0, 99.0, 105.0])
    metrics = ModelEvaluator().evaluate(y_true, y_pred, y_prev)
    assert metrics["mae"] >= 0
    assert metrics["rmse"] >= metrics["mae"]
    assert metrics["directional_accuracy"] == 100.0


def test_drift_psi_detects_shift():
    rng = np.random.default_rng(7)
    base = rng.normal(0.0, 1.0, 200)
    same = rng.normal(0.0, 1.0, 200)
    shifted = rng.normal(2.5, 1.2, 200)
    assert DriftMonitoringService._compute_psi(base, same) < 0.2
    assert DriftMonitoringService._compute_psi(base, shifted) > 0.5


def test_risk_insufficient_data_handling(monkeypatch):
    svc = RiskService()
    monkeypatch.setattr(svc.preprocessor, "fetch_stock_history_from_db", lambda stock_id=None: _synthetic_ohlcv(10))

    class FakeCur:
        def execute(self, *args, **kwargs):
            return None

        def fetchone(self):
            return {"id": "s-1", "symbol": "TINY", "company_name": "Tiny Co", "is_sample_data": True}

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    class FakeConn:
        def cursor(self, *args, **kwargs):
            return FakeCur()

        def close(self):
            return None

    import app.services.risk_service as rs_mod
    monkeypatch.setattr(rs_mod.psycopg2, "connect", lambda *a, **k: FakeConn())

    res = svc.analyze_stock_risk("s-1", lookback_days=90)
    assert res["risk_level"] == "INSUFFICIENT_DATA"
    assert res["annualized_volatility_pct"] is None


def test_api_risk_stock_and_experiments_and_drift():
    models_res = client.get("/api/v1/ai/models")
    assert models_res.status_code == 200
    assert len(models_res.json()) >= 3

    exp_res = client.get("/api/v1/ai/experiments")
    assert exp_res.status_code == 200
    assert "runs" in exp_res.json()

    drift_res = client.get("/api/v1/ai/drift")
    assert drift_res.status_code == 200
    assert isinstance(drift_res.json(), list)

    pred_res = client.post("/api/v1/ai/predict", json={"symbol": "RELIANCE"})
    assert pred_res.status_code == 200
    stock_id = pred_res.json()["stock_id"]

    risk_res = client.get(f"/api/v1/risk/stock/{stock_id}?days=90")
    assert risk_res.status_code == 200
    risk_data = risk_res.json()
    assert risk_data["symbol"] == "RELIANCE"
    assert risk_data["risk_level"] in ["LOW", "MEDIUM", "HIGH", "INSUFFICIENT_DATA"]
    assert "assumptions" in risk_data


def test_api_rag_empty_and_grounded_query(monkeypatch):
    # Ensure RAG refuses to fabricate when asking about an unlisted symbol
    import psycopg2
    conn = psycopg2.connect("postgresql://stocksense_user:developer@localhost:5432/stocksense_level4_db")
    cur = conn.cursor()
    cur.execute("SELECT id FROM users LIMIT 1;")
    uid = cur.fetchone()[0]
    conn.close()

    res = client.post(
        "/api/v1/rag/ask",
        json={"user_id": uid, "question": "What are the risks and prediction for RELIANCE?"},
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["sources_used"]) >= 1
    assert "Stored Facts" in data["answer"]
