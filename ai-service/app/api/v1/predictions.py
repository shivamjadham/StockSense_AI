from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from app.schemas.prediction import PredictionRequest, PredictionResponse
from app.services.predictor_service import PredictorService

router = APIRouter()
predictor = PredictorService()

@router.post("/predict", response_model=PredictionResponse)
def predict_stock(request: PredictionRequest):
    try:
        res = predictor.predict_next_day(
            stock_id=request.stock_id,
            symbol=request.symbol,
            model_name=request.model_name or "XGBoost Regressor"
        )
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@router.get("/predict/{stock_id}", response_model=PredictionResponse)
def get_stock_prediction(
    stock_id: str,
    symbol: Optional[str] = Query(None),
    model: Optional[str] = Query("XGBoost Regressor")
):
    try:
        res = predictor.predict_next_day(stock_id=stock_id, symbol=symbol, model_name=model)
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
