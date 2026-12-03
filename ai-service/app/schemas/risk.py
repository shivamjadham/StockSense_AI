from pydantic import BaseModel
from typing import Optional, Dict, Any, List


class StockRiskResponse(BaseModel):
    stock_id: str
    symbol: str
    company_name: Optional[str] = None
    calculation_period_days: int
    data_points_used: int
    historical_volatility_daily_pct: Optional[float] = None
    annualized_volatility_pct: Optional[float] = None
    max_drawdown_pct: Optional[float] = None
    sharpe_ratio: Optional[float] = None
    beta: Optional[float] = None
    var_95_daily_pct: Optional[float] = None
    var_99_daily_pct: Optional[float] = None
    risk_level: str
    benchmark_used: str
    assumptions: Dict[str, Any]
    calculated_at: str
    is_sample_data: bool = True
    disclaimer: str


class PortfolioRiskRequest(BaseModel):
    user_id: Optional[str] = None
    portfolio_id: Optional[str] = None
    lookback_days: int = 90
