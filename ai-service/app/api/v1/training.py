from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
import psycopg2
from psycopg2.extras import RealDictCursor
from app.config import settings
from app.schemas.evaluation import TrainingRunResponse, ModelEvaluationMetrics
from app.services.model_trainer import ModelTrainerService
from app.services.mlflow_service import MlflowService

router = APIRouter()
trainer = ModelTrainerService()
mlflow_service = MlflowService()

@router.get("/models")
def list_models():
    conn = psycopg2.connect(settings.DATABASE_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT 
                    m.id, 
                    m.name, 
                    m.algorithm, 
                    m.version, 
                    m.description, 
                    m."isActive",
                    e.mae, 
                    e.mse, 
                    e.rmse, 
                    e.r2, 
                    e."directionalAccuracy" as directional_accuracy,
                    e."evaluatedAt" as evaluated_at
                FROM ml_models m
                LEFT JOIN LATERAL (
                    SELECT mae, mse, rmse, r2, "directionalAccuracy", "evaluatedAt"
                    FROM model_evaluations
                    WHERE "modelId" = m.id
                    ORDER BY "evaluatedAt" DESC LIMIT 1
                ) e ON true
                ORDER BY m.name ASC;
            """)
            models = cur.fetchall()
            return models
    finally:
        conn.close()

@router.post("/train", response_model=TrainingRunResponse)
def trigger_model_training():
    try:
        evaluations = trainer.train_all_models()
        model_names = [e["model_name"] for e in evaluations]
        return {
            "status": "success",
            "models_trained": model_names,
            "evaluations": evaluations,
            "message": f"Successfully trained and evaluated {len(model_names)} models across all Indian stocks."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model training failed: {str(e)}")



@router.get("/experiments")
def list_mlflow_experiments():
    try:
        return mlflow_service.list_experiments()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list MLflow experiments: {str(e)}")


@router.post("/models/{model_id}/activate")
def activate_model(model_id: str):
    try:
        return mlflow_service.activate_model(model_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to activate model: {str(e)}")
