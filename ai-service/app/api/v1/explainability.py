from fastapi import APIRouter, HTTPException, Query
from typing import Optional, Dict, Any
from app.services.shap_service import ShapExplainabilityService

router = APIRouter()
shap_service = ShapExplainabilityService()

@router.get("/explain/{stock_id}")
def explain_prediction(stock_id: str, model: Optional[str] = Query("XGBoost Regressor")):
    try:
        res = shap_service.explain_prediction(stock_id=stock_id, model_name=model)
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SHAP explanation failed: {str(e)}")
