import os
from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    SERVICE_NAME: str = "StockSense AI ML Service"
    ENVIRONMENT: str = "development"
    PORT: int = 8001
    HOST: str = "0.0.0.0"
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    
    # Target PostgreSQL connection (Level 4)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql://stocksense_user:developer@localhost:5432/stocksense_level4_db"
    )
    
    # Model Artifacts & MLflow
    MODEL_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
    FINBERT_MODEL_NAME: str = "ProsusAI/finbert"
    FINBERT_OFFLINE: bool = os.getenv("FINBERT_OFFLINE", "true").lower() == "true"
    USE_GPU: bool = False
    MLFLOW_TRACKING_URI: str = os.getenv("MLFLOW_TRACKING_URI", "mlruns")
    MLFLOW_EXPERIMENT_NAME: str = os.getenv("MLFLOW_EXPERIMENT_NAME", "StockSense_AI_Level4")

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
