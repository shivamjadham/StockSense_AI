from pydantic import BaseModel
from typing import Optional, Dict, List

class ModelEvaluationMetrics(BaseModel):
    model_name: str
    algorithm: str
    version: str
    mae: float
    mse: float
    rmse: float
    r2: float
    directional_accuracy: Optional[float] = None
    dataset_size: int
    train_split_ratio: float
    evaluated_at: str

class TrainingRunResponse(BaseModel):
    status: str
    models_trained: List[str]
    evaluations: List[ModelEvaluationMetrics]
    message: str
