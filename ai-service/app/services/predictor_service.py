import os
import joblib
import numpy as np
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from typing import Dict, Any, Optional
from datetime import datetime, timedelta

from app.config import settings
from app.core.logging import logger
from app.schemas.prediction import PredictionResponse
from app.services.data_preprocessor import DataPreprocessor
from app.services.feature_engineering import FeatureEngineeringService, FEATURE_COLUMNS
from app.services.model_trainer import ModelTrainerService

class PredictorService:
    def __init__(self):
        self.preprocessor = DataPreprocessor()
        self.feature_service = FeatureEngineeringService()
        self.trainer = ModelTrainerService()

    def predict_next_day(
        self, 
        stock_id: str, 
        symbol: Optional[str] = None, 
        model_name: str = "XGBoost Regressor"
    ) -> Dict[str, Any]:
        """
        Generates next trading day closing price prediction for given stock.
        """
        # 1. Fetch historical data
        df = self.preprocessor.fetch_stock_history_from_db(stock_id=stock_id, symbol=symbol)
        if df.empty or len(df) < 25:
            raise ValueError(f"Insufficient historical candle data for stock {stock_id} (minimum 25 days required)")

        latest_candle = df.iloc[-1]
        current_price = float(latest_candle['close'])
        symbol = df.iloc[0]['symbol']
        stock_id = str(df.iloc[0]['stock_id'])

        # 2. Extract latest technical features
        features = self.feature_service.extract_latest_features(df)

        # 3. Load active model
        model, model_info = self._get_or_load_model(model_name)

        # 4. Predict
        feature_vector = np.array([[features[col] for col in FEATURE_COLUMNS]])
        raw_pred = float(model.predict(feature_vector)[0])
        predicted_price = round(raw_pred, 2)

        # Predicted percentage return
        predicted_return = round(((predicted_price - current_price) / current_price) * 100, 2)

        # Direction
        if predicted_return > 0.25:
            direction = "UP"
        elif predicted_return < -0.25:
            direction = "DOWN"
        else:
            direction = "FLAT"

        # Confidence bounds using model RMSE
        rmse = model_info.get("rmse", current_price * 0.02)
        confidence_lower = round(max(0.0, predicted_price - (1.96 * rmse)), 2)
        confidence_upper = round(predicted_price + (1.96 * rmse), 2)

        # Target date (next business day, skipping weekend)
        last_date = latest_candle['date']
        target_date = self._get_next_trading_day(last_date)

        # Explanation synthesis
        rsi = features.get('rsi_14', 50)
        macd = features.get('macd', 0)
        explanation = (
            f"{model_name} projects {symbol} closing at ₹{predicted_price:,.2f} on {target_date.strftime('%Y-%m-%d')} "
            f"({'+' if predicted_return >= 0 else ''}{predicted_return}% vs current price of ₹{current_price:,.2f}). "
            f"Model factors indicate RSI at {rsi:.1f} ({'Overbought' if rsi > 70 else 'Oversold' if rsi < 30 else 'Neutral'}) "
            f"and MACD momentum at {macd:.2f}."
        )

        response = {
            "stock_id": stock_id,
            "symbol": symbol,
            "model_name": model_name,
            "model_version": model_info.get("version", "1.0.0"),
            "current_price": current_price,
            "predicted_price": predicted_price,
            "predicted_return_pct": predicted_return,
            "horizon": "ONE_DAY",
            "target_date": target_date.strftime("%Y-%m-%d"),
            "confidence_lower": confidence_lower,
            "confidence_upper": confidence_upper,
            "direction": direction,
            "features_used": features,
            "explanation": explanation,
            "generated_at": datetime.now().isoformat(),
            "is_sample_data": True
        }

        # Persist prediction in database
        self._persist_prediction(stock_id, model_info.get("id"), response)

        return response

    def _get_next_trading_day(self, current_dt) -> datetime:
        if isinstance(current_dt, str):
            dt = datetime.fromisoformat(current_dt)
        elif hasattr(current_dt, 'to_pydatetime'):
            dt = current_dt.to_pydatetime()
        else:
            dt = current_dt

        next_day = dt + timedelta(days=1)
        # Skip Saturday (5) and Sunday (6)
        while next_day.weekday() >= 5:
            next_day += timedelta(days=1)
        return next_day

    def _get_or_load_model(self, model_name: str) -> tuple:
        conn = self.preprocessor.get_db_connection()
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                    SELECT m.id, m.name, m.version, m."artifactPath", e.rmse, e.r2
                    FROM ml_models m
                    LEFT JOIN model_evaluations e ON m.id = e."modelId"
                    WHERE m.name = %s
                    ORDER BY e."evaluatedAt" DESC LIMIT 1;
                """, (model_name,))
                model_row = cur.fetchone()
        finally:
            conn.close()

        if not model_row or not model_row.get("artifactPath") or not os.path.exists(model_row["artifactPath"]):
            logger.info(f"Model artifact for '{model_name}' not ready. Initiating training...")
            self.trainer.train_all_models()
            return self._get_or_load_model(model_name)

        model = joblib.load(model_row["artifactPath"])
        return model, model_row

    def _persist_prediction(self, stock_id: str, model_id: Optional[str], pred: Dict[str, Any]):
        if not model_id:
            return
        conn = self.preprocessor.get_db_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO stock_predictions (
                        id, "stockId", "modelId", "predictedPrice", "currentPrice", "predictedReturn",
                        horizon, "targetDate", "confidenceLower", "confidenceUpper", "featuresUsed", explanation, "createdAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, 'ONE_DAY', %s, %s, %s, %s, %s, NOW()
                    );
                """, (
                    stock_id,
                    model_id,
                    pred["predicted_price"],
                    pred["current_price"],
                    pred["predicted_return_pct"],
                    pred["target_date"],
                    pred["confidence_lower"],
                    pred["confidence_upper"],
                    Json(pred["features_used"]),
                    pred["explanation"]
                ))
                conn.commit()
        except Exception as e:
            logger.warn(f"Failed to persist prediction to database: {e}")
        finally:
            conn.close()
