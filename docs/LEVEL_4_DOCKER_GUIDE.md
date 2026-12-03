# StockSense AI — Level 4 Docker & Docker Compose Guide

## 1. What Is Docker & Why Is It Optional Here?
Docker packages each service (`web`, `api`, `ai-service`, `postgres`, `redis`, `prometheus`, `grafana`) into isolated containers so they behave identically on any machine.

**Important Safety Design:**
- Docker Compose is **100% optional** — your existing local Ubuntu workflow (`npm run dev:api`, `npm run dev:web`, `.venv/bin/uvicorn`) continues untouched.
- `docker-compose.yml` uses **separate ports** (`5433` Postgres, `6380` Redis) and **separate Docker named volumes** so it NEVER modifies or deletes your local `stocksense_db`, `stocksense_level3_db`, or `stocksense_level4_db` databases.

---

## 2. Files Added
- [docker-compose.yml](file:///home/developer/Desktop/AI_Stock_Platform/docker-compose.yml)
- [.env.docker.example](file:///home/developer/Desktop/AI_Stock_Platform/.env.docker.example)
- [apps/api/Dockerfile](file:///home/developer/Desktop/AI_Stock_Platform/apps/api/Dockerfile) *(multi-stage non-root Node 20 build)*
- [apps/web/Dockerfile](file:///home/developer/Desktop/AI_Stock_Platform/apps/web/Dockerfile) *(multi-stage non-root Node 20 build)*
- [ai-service/Dockerfile](file:///home/developer/Desktop/AI_Stock_Platform/ai-service/Dockerfile) *(CPU-only Python 3.12 non-root image)*
- [.dockerignore](file:///home/developer/Desktop/AI_Stock_Platform/.dockerignore) & [ai-service/.dockerignore](file:///home/developer/Desktop/AI_Stock_Platform/ai-service/.dockerignore)

---

## 3. Running With Docker (Optional)
1. Copy the Docker env template and set strong passwords:
   ```bash
   cp .env.docker.example .env.docker
   ```
2. Build and start all containers:
   ```bash
   docker compose --env-file .env.docker up --build
   ```
3. Initialize schema inside the **Docker container only** (if starting a fresh container DB):
   ```bash
   docker compose --env-file .env.docker exec api npx --workspace=@stocksense/api prisma migrate deploy
   ```
4. Stop containers without deleting volumes:
   ```bash
   docker compose down
   ```
