from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.services.drift_service import DriftMonitoringService

router = APIRouter()
drift_service = DriftMonitoringService()


@router.get("/drift")
def list_drift_reports(limit: int = Query(20, ge=1, le=50)):
    try:
        return drift_service.get_drift_history(limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch drift history: {str(e)}")


@router.post("/drift/check")
def check_drift(model_name: str = Query("XGBoost Regressor"), stock_id: Optional[str] = Query(None)):
    try:
        return drift_service.check_model_drift(model_name=model_name, stock_id=stock_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Drift check failed: {str(e)}")
