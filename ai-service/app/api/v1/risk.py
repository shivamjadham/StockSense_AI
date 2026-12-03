from fastapi import APIRouter, HTTPException, Query
from app.schemas.risk import StockRiskResponse, PortfolioRiskRequest
from app.services.risk_service import RiskService

router = APIRouter()
risk_service = RiskService()


@router.get("/stock/{stock_id}", response_model=StockRiskResponse)
def get_stock_risk(stock_id: str, days: int = Query(90, ge=5, le=365)):
    try:
        return risk_service.analyze_stock_risk(stock_id=stock_id, lookback_days=days)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Risk calculation failed: {str(e)}")


@router.post("/portfolio")
def analyze_portfolio_risk(request: PortfolioRiskRequest):
    if not request.portfolio_id:
        raise HTTPException(status_code=400, detail="portfolio_id is required")
    try:
        return risk_service.analyze_portfolio_risk(
            portfolio_id=request.portfolio_id,
            lookback_days=request.lookback_days,
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Portfolio risk calculation failed: {str(e)}")
