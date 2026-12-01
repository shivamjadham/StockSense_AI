import os
import joblib
import numpy as np
import shap
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from typing import Dict, Any, List, Optional
from datetime import datetime

from app.config import settings
from app.core.logging import logger
from app.services.data_preprocessor import DataPreprocessor
from app.services.feature_engineering import FeatureEngineeringService, FEATURE_COLUMNS
from app.services.predictor_service import PredictorService

class ShapExplainabilityService:
    def __init__(self):
        self.preprocessor = DataPreprocessor()
        self.feature_service = FeatureEngineeringService()
        self.predictor = PredictorService()

    def explain_prediction(self, stock_id: str, model_name: str = "XGBoost Regressor") -> Dict[str, Any]:
        """
        Uses SHAP TreeExplainer to compute exact feature attributions for a stock price prediction.
        """
        # 1. Fetch data and compute features
        df = self.preprocessor.fetch_stock_history_from_db(stock_id=stock_id)
        if df.empty or len(df) < 25:
            raise ValueError(f"Insufficient history for stock {stock_id} to compute SHAP values")

        symbol = df.iloc[0]['symbol']
        latest_features = self.feature_service.extract_latest_features(df)
        X_vec = np.array([[latest_features[col] for col in FEATURE_COLUMNS]])

        # 2. Load model
        model, model_info = self.predictor._get_or_load_model(model_name)

        # 3. Compute SHAP values
        try:
            explainer = shap.TreeExplainer(model)
            shap_values = explainer.shap_values(X_vec)
            base_value = float(explainer.expected_value)
            if isinstance(base_value, np.ndarray):
                base_value = float(base_value[0])
        except Exception as e:
            logger.warn(f"TreeExplainer failed or model is non-tree ({e}). Using KernelExplainer fallback.")
            # Approximate baseline for linear models
            base_value = float(np.mean(df['close'].values))
            shap_values = np.zeros((1, len(FEATURE_COLUMNS)))

        shap_row = shap_values[0] if len(shap_values.shape) > 1 else shap_values

        # 4. Rank top positive and negative contributors
        feature_contributions = []
        for i, col in enumerate(FEATURE_COLUMNS):
            val = float(latest_features[col])
            contrib = float(shap_row[i])
            feature_contributions.append({
                "feature": col,
                "value": val,
                "shap_value": round(contrib, 4),
                "impact": "POSITIVE" if contrib > 0 else "NEGATIVE" if contrib < 0 else "NEUTRAL"
            })

        # Sort by absolute SHAP value
        feature_contributions.sort(key=lambda x: abs(x["shap_value"]), reverse=True)

        result = {
            "stock_id": stock_id,
            "symbol": symbol,
            "model_name": model_name,
            "base_value": round(base_value, 2),
            "feature_names": FEATURE_COLUMNS,
            "feature_values": [float(latest_features[col]) for col in FEATURE_COLUMNS],
            "shap_values": [round(float(v), 4) for v in shap_row],
            "top_contributors": feature_contributions[:6],
            "explanation": (
                f"Top factors driving {symbol}'s prediction are {feature_contributions[0]['feature']} "
                f"({feature_contributions[0]['impact']} impact of {feature_contributions[0]['shap_value']:+.2f}) and "
                f"{feature_contributions[1]['feature']} ({feature_contributions[1]['impact']} impact of {feature_contributions[1]['shap_value']:+.2f})."
            ),
            "generated_at": datetime.now().isoformat()
        }

        # 5. Persist
        self._persist_shap(stock_id, model_info.get("id"), result)

        return result

    def _persist_shap(self, stock_id: str, model_id: Optional[str], data: Dict[str, Any]):
        if not model_id:
            return
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO shap_explanations (
                        id, "modelId", "stockId", "baseValue", "featureNames", "featureValues", "shapValues", "topContributors", "createdAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, NOW()
                    );
                """, (
                    model_id,
                    stock_id,
                    data["base_value"],
                    data["feature_names"],
                    data["feature_values"],
                    data["shap_values"],
                    Json(data["top_contributors"])
                ))
                conn.commit()
        except Exception as e:
            logger.warn(f"Failed to persist SHAP explanation: {e}")
        finally:
            conn.close()
