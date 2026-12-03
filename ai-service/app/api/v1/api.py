from fastapi import APIRouter
from app.api.v1.health import router as health_router
from app.api.v1.predictions import router as predictions_router
from app.api.v1.training import router as training_router
from app.api.v1.sentiment import router as sentiment_router
from app.api.v1.recommendations import router as recommendations_router
from app.api.v1.explainability import router as explainability_router
from app.api.v1.risk import router as risk_router
from app.api.v1.rag import router as rag_router
from app.api.v1.drift import router as drift_router

api_router = APIRouter()

api_router.include_router(health_router, tags=["Health"])
api_router.include_router(predictions_router, prefix="/ai", tags=["Predictions"])
api_router.include_router(training_router, prefix="/ai", tags=["Training"])
api_router.include_router(sentiment_router, prefix="/ai/sentiment", tags=["Sentiment"])
api_router.include_router(recommendations_router, prefix="/ai", tags=["Recommendations"])
api_router.include_router(explainability_router, prefix="/ai", tags=["Explainability"])
api_router.include_router(risk_router, prefix="/risk", tags=["Risk Management"])
api_router.include_router(rag_router, prefix="/rag", tags=["AI Research Assistant (RAG)"])
api_router.include_router(drift_router, prefix="/ai", tags=["Model Drift Monitoring"])
