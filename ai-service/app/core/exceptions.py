from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
from app.core.logging import logger

class ModelNotFoundError(Exception):
    def __init__(self, message: str = "Trained model artifact not found"):
        self.message = message
        super().__init__(self.message)

class InsufficientDataError(Exception):
    def __init__(self, message: str = "Insufficient historical data for feature calculation"):
        self.message = message
        super().__init__(self.message)

async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception on {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error in AI service", "error": str(exc)}
    )
