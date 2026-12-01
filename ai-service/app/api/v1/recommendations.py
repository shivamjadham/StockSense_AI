from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.schemas.recommendation import RecommendationResponse, RecommendationRequest
from app.services.recommendation_service import RecommendationService

router = APIRouter()
rec_service = RecommendationService()

@router.get("/recommend/{stock_id}", response_model=RecommendationResponse)
def get_recommendation(stock_id: str, symbol: Optional[str] = Query(None)):
    try:
        res = rec_service.generate_recommendation(stock_id=stock_id, symbol=symbol)
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation failed: {str(e)}")

@router.post("/recommend", response_model=RecommendationResponse)
def post_recommendation(request: RecommendationRequest):
    try:
        res = rec_service.generate_recommendation(stock_id=request.stock_id, symbol=request.symbol)
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation failed: {str(e)}")
