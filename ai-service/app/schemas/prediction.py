from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class PredictionRequest(BaseModel):
    stock_id: Optional[str] = None
    symbol: str
    model_name: Optional[str] = "XGBoost Regressor"
    horizon: Optional[str] = "ONE_DAY"
    features_override: Optional[Dict[str, float]] = None

class PredictionResponse(BaseModel):
    stock_id: str
    symbol: str
    model_name: str
    model_version: str
    current_price: float
    predicted_price: float
    predicted_return_pct: float
    horizon: str
    target_date: str
    confidence_lower: Optional[float] = None
    confidence_upper: Optional[float] = None
    direction: str # "UP", "DOWN", "FLAT"
    features_used: Dict[str, float]
    explanation: str
    generated_at: str
    is_sample_data: bool = True
