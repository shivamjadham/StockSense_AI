# StockSense AI — Level 4 Local Setup & Run Guide

## 1. Local Non-Docker Startup (Default Ubuntu Workflow)
You do **not** need Docker to run StockSense AI locally. Start the three services in three terminals:

### Terminal 1 — Python AI Microservice (Port 8001)
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001
```

### Terminal 2 — NestJS API Gateway (Port 8000)
```bash
cd /home/developer/Desktop/AI_Stock_Platform
npm run dev:api
```

### Terminal 3 — Next.js Frontend (Port 3000)
```bash
cd /home/developer/Desktop/AI_Stock_Platform
npm run dev:web
```

---

## 2. Optional: Viewing Local MLflow Tracking UI
To browse all tracked training runs, parameters, and metrics in MLflow's web UI:
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
.venv/bin/mlflow ui --backend-store-uri file:///home/developer/Desktop/AI_Stock_Platform/ai-service/mlruns --port 5000
```
Then open `http://localhost:5000` in your browser.

---

## 3. Verifying Databases & Services
- **PostgreSQL Active Database Check:**
  ```bash
  cd /home/developer/Desktop/AI_Stock_Platform/apps/api && npx prisma migrate status
  ```
  Verify output says `stocksense_level4_db` and `Database schema is up to date!`.
- **Redis Check:** `redis-cli ping` -> `PONG`
- **API Health:** `curl http://localhost:8000/api/health`
- **AI Microservice Health:** `curl http://localhost:8001/api/v1/health`

---

## 4. Common Errors & Troubleshooting
- **`EADDRINUSE` on port 3000 / 8000 / 8001:** Another instance is already running. Check with `lsof -i :8000` and stop the old process before restarting.
- **`JWT_ACCESS_SECRET must be configured`:** Ensure `.env` and `apps/api/.env` exist and contain valid non-empty secrets.
- **`Insufficient historical candles` in Risk Dashboard:** Any stock with fewer than 20 daily candles safely returns `INSUFFICIENT_DATA` instead of guessing metrics.
