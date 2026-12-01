import psycopg2
from psycopg2.extras import RealDictCursor, Json
from typing import Dict, Any, Optional
from datetime import datetime

from app.config import settings
from app.core.logging import logger
from app.services.predictor_service import PredictorService
from app.services.sentiment_service import SentimentService

class RecommendationService:
    def __init__(self):
        self.predictor = PredictorService()
        self.sentiment = SentimentService()

    def generate_recommendation(self, stock_id: str, symbol: Optional[str] = None) -> Dict[str, Any]:
        """
        Synthesizes Technical Momentum, ML Price Prediction, and Financial News Sentiment
        into an explainable, educational research classification.
        """
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                if not symbol:
                    cur.execute("SELECT symbol, \"currentPrice\" FROM stocks WHERE id = %s", (stock_id,))
                    s = cur.fetchone()
                    if not s:
                        raise ValueError(f"Stock {stock_id} not found")
                    symbol = s['symbol']

                # Fetch latest news sentiment for this stock if exists
                cur.execute("""
                    SELECT sentiment, "compoundScore"
                    FROM news_sentiments
                    WHERE "stockId" = %s
                    ORDER BY "analyzedAt" DESC LIMIT 5;
                """, (stock_id,))
                recent_sentiments = cur.fetchall()
        finally:
            conn.close()

        # 1. ML Prediction Factor
        prediction = self.predictor.predict_next_day(stock_id=stock_id, symbol=symbol)
        predicted_return = prediction["predicted_return_pct"]
        features = prediction["features_used"]

        # Score ML (-1.0 to +1.0)
        ml_score = max(-1.0, min(1.0, predicted_return / 2.0))

        # 2. Technical Momentum Factor
        rsi = features.get('rsi_14', 50.0)
        sma20 = features.get('sma_20', prediction['current_price'])
        sma10 = features.get('sma_10', prediction['current_price'])
        macd = features.get('macd', 0.0)

        tech_score = 0.0
        if rsi > 55 and sma10 > sma20:
            tech_score += 0.6
        elif rsi < 45 and sma10 < sma20:
            tech_score -= 0.6

        if macd > 0:
            tech_score += 0.4
        else:
            tech_score -= 0.4

        tech_score = max(-1.0, min(1.0, tech_score))

        # 3. Sentiment Factor
        if recent_sentiments:
            avg_compound = float(sum(r['compoundScore'] for r in recent_sentiments) / len(recent_sentiments))
        else:
            avg_compound = 0.05 # neutral default

        sentiment_score = max(-1.0, min(1.0, avg_compound))

        # Composite multi-factor score: 40% ML + 35% Technical + 25% Sentiment
        composite_score = round((0.40 * ml_score) + (0.35 * tech_score) + (0.25 * sentiment_score), 4)

        if composite_score >= 0.20:
            classification = "BULLISH"
        elif composite_score <= -0.20:
            classification = "BEARISH"
        else:
            classification = "NEUTRAL"

        confidence_score = round(min(1.0, 0.5 + (abs(composite_score) * 0.5)), 2)

        # Risk assessment
        volatility = features.get('volatility_10d', 0.015)
        if volatility > 0.025:
            risk_level = "HIGH"
        elif volatility < 0.012:
            risk_level = "LOW"
        else:
            risk_level = "MODERATE"

        summary = (
            f"Overall research stance for {symbol} is {classification} (Composite Score: {composite_score:+.2f}). "
            f"Technical momentum indicates { 'Bullish alignment' if tech_score > 0 else 'Bearish pressure' } "
            f"with RSI at {rsi:.1f}. ML model projects {predicted_return:+.2f}% next-day return. "
            f"News sentiment provides a { 'constructive' if sentiment_score >= 0 else 'cautious' } backdrop."
        )

        recommendation = {
            "stock_id": stock_id,
            "symbol": symbol,
            "classification": classification,
            "stance": classification,
            "composite_score": composite_score,
            "confidence_score": confidence_score,
            "summary": summary,
            "technical_factors": {
                "rsi_14": rsi,
                "sma_10": sma10,
                "sma_20": sma20,
                "macd": macd,
                "technical_score": tech_score
            },
            "prediction_factors": {
                "model_name": prediction["model_name"],
                "predicted_price": prediction["predicted_price"],
                "predicted_return_pct": predicted_return,
                "ml_score": ml_score
            },
            "sentiment_factors": {
                "average_compound": avg_compound,
                "sentiment_score": sentiment_score
            },
            "risk_level": risk_level,
            "generated_at": datetime.now().isoformat(),
            "disclaimer": "Educational research synthesis. Not financial advice."
        }

        # Persist to PostgreSQL
        self._persist_recommendation(stock_id, recommendation)

        return recommendation

    def _persist_recommendation(self, stock_id: str, rec: Dict[str, Any]):
        conn = psycopg2.connect(settings.DATABASE_URL)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO ai_recommendations (
                        id, "stockId", classification, "confidenceScore", summary,
                        "technicalFactors", "predictionFactors", "sentimentFactors", "riskLevel", "generatedAt"
                    ) VALUES (
                        gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s, NOW()
                    );
                """, (
                    stock_id,
                    rec["classification"],
                    rec["confidence_score"],
                    rec["summary"],
                    Json(rec["technical_factors"]),
                    Json(rec["prediction_factors"]),
                    Json(rec["sentiment_factors"]),
                    rec["risk_level"]
                ))
                conn.commit()
        except Exception as e:
            logger.warn(f"Failed to persist AI recommendation: {e}")
        finally:
            conn.close()
