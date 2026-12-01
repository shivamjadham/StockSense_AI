from pydantic import BaseModel
from typing import Optional, List, Dict

class SentimentAnalyzeRequest(BaseModel):
    text: str
    headline_only: bool = True
    stock_symbol: Optional[str] = None
    news_id: Optional[str] = None

class BatchSentimentRequest(BaseModel):
    news_items: List[Dict[str, str]] # list of {"id": "...", "text": "...", "symbol": "..."}

class SentimentResponse(BaseModel):
    news_id: Optional[str] = None
    text: str
    sentiment: str # "POSITIVE", "NEGATIVE", "NEUTRAL"
    positive_score: float
    negative_score: float
    neutral_score: float
    compound_score: float # between -1.0 and +1.0
    stock_symbol: Optional[str] = None
    analyzed_at: str

class BatchSentimentResponse(BaseModel):
    results: List[SentimentResponse]
    total_analyzed: int
    summary: Dict[str, int] # counts of POSITIVE, NEGATIVE, NEUTRAL
