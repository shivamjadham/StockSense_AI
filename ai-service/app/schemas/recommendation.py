from pydantic import BaseModel
from typing import Optional, Dict, Any, List

class RecommendationRequest(BaseModel):
    stock_id: str
    symbol: str

class RecommendationResponse(BaseModel):
    stock_id: str
    symbol: str
    classification: str # "BULLISH", "BEARISH", "NEUTRAL", "INSUFFICIENT_DATA"
    confidence_score: float # 0.0 to 1.0
    summary: str
    technical_factors: Dict[str, Any]
    prediction_factors: Dict[str, Any]
    sentiment_factors: Dict[str, Any]
    risk_level: str # "LOW", "MODERATE", "HIGH"
    generated_at: str
    disclaimer: str = "Educational research analysis only. Not financial advice."
