from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api.v1.api import api_router
from app.core.logging import logger
from app.core.exceptions import global_exception_handler

app = FastAPI(
    title=settings.SERVICE_NAME,
    version="1.0.0",
    description="StockSense AI Level 3: Python Machine Learning, FinBERT Sentiment & SHAP Explainability Service",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers
app.add_exception_handler(Exception, global_exception_handler)

# Include API Router
app.include_router(api_router, prefix="/api/v1")

@app.on_event("startup")
async def startup_event():
    logger.info(f"🚀 {settings.SERVICE_NAME} starting on port {settings.PORT} (Environment: {settings.ENVIRONMENT})")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info(f"🛑 {settings.SERVICE_NAME} shutting down...")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
