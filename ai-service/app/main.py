import time
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api.v1.api import api_router
from app.core.logging import logger
from app.core.exceptions import global_exception_handler
from app.api.v1.health import _get_memory_info

_REQUEST_COUNT = 0
_ERROR_COUNT = 0
_TOTAL_LATENCY_MS = 0.0
_START_TIME = time.time()

app = FastAPI(
    title=settings.SERVICE_NAME,
    version="1.4.0",
    description="StockSense AI Level 4: Python ML, Risk Analytics, Local RAG, MLflow & Drift Monitoring Service",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def observability_middleware(request: Request, call_next):
    global _REQUEST_COUNT, _ERROR_COUNT, _TOTAL_LATENCY_MS
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start) * 1000.0
    _REQUEST_COUNT += 1
    _TOTAL_LATENCY_MS += elapsed_ms
    if response.status_code >= 400:
        _ERROR_COUNT += 1
        logger.warning(f"HTTP {response.status_code} on {request.method} {request.url.path} ({elapsed_ms:.1f}ms)")
    return response


app.add_exception_handler(Exception, global_exception_handler)
app.include_router(api_router, prefix="/api/v1")


@app.get("/metrics", include_in_schema=False)
def prometheus_metrics():
    mem = _get_memory_info()
    uptime = round(time.time() - _START_TIME, 2)
    avg_lat = round(_TOTAL_LATENCY_MS / _REQUEST_COUNT, 2) if _REQUEST_COUNT else 0.0
    lines = [
        "# HELP stocksense_ai_up Python AI microservice availability",
        "# TYPE stocksense_ai_up gauge",
        "stocksense_ai_up 1",
        "# HELP stocksense_ai_requests_total Total HTTP requests handled by FastAPI",
        "# TYPE stocksense_ai_requests_total counter",
        f"stocksense_ai_requests_total {_REQUEST_COUNT}",
        "# HELP stocksense_ai_errors_total Total 4xx/5xx responses in FastAPI",
        "# TYPE stocksense_ai_errors_total counter",
        f"stocksense_ai_errors_total {_ERROR_COUNT}",
        "# HELP stocksense_ai_avg_latency_ms Average request latency in ms",
        "# TYPE stocksense_ai_avg_latency_ms gauge",
        f"stocksense_ai_avg_latency_ms {avg_lat}",
        "# HELP stocksense_ai_memory_percent_used Host memory utilization percent",
        "# TYPE stocksense_ai_memory_percent_used gauge",
        f"stocksense_ai_memory_percent_used {mem.get('percent_used', 0)}",
        "# HELP stocksense_ai_uptime_seconds Process uptime in seconds",
        "# TYPE stocksense_ai_uptime_seconds gauge",
        f"stocksense_ai_uptime_seconds {uptime}",
    ]
    return Response(content="\n".join(lines) + "\n", media_type="text/plain; version=0.0.4")


@app.on_event("startup")
async def startup_event():
    logger.info(f"{settings.SERVICE_NAME} starting on port {settings.PORT} (Environment: {settings.ENVIRONMENT})")


@app.on_event("shutdown")
async def shutdown_event():
    logger.info(f"{settings.SERVICE_NAME} shutting down...")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
