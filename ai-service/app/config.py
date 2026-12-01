import os
from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    SERVICE_NAME: str = "StockSense AI ML Service"
    ENVIRONMENT: str = "development"
    PORT: int = 8001
    HOST: str = "0.0.0.0"
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    
    # Target PostgreSQL connection (Level 3)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql://stocksense_user:developer@localhost:5432/stocksense_level3_db"
    )
    
    # Model Artifacts
    MODEL_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
    FINBERT_MODEL_NAME: str = "ProsusAI/finbert"
    FINBERT_OFFLINE: bool = os.getenv("FINBERT_OFFLINE", "true").lower() == "true"
    USE_GPU: bool = False

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
