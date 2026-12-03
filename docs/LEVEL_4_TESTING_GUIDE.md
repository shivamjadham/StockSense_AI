# StockSense AI — Level 4 Automated Testing Guide

## 1. Why Multiple Test Layers Matter
- **Unit Tests (Mocked / Isolated):** Run in seconds, test edge cases (e.g., wrong password, <20 days insufficient data, RBAC 403) without modifying any database.
- **Controller Integration Tests (Supertest):** Verify DTO validation (`400 Bad Request`), HTTP status codes, and routing using a lightweight in-memory NestJS app.
- **End-to-End Tests (`e2e-suite.ts`):** Verify the full live stack (Next.js + NestJS + FastAPI + PostgreSQL `stocksense_level4_db` + Redis).

---

## 2. How to Run All Test Suites Locally

### 1. Python AI & Risk Service (Pytest)
```bash
cd /home/developer/Desktop/AI_Stock_Platform/ai-service
PYTHONPATH=. .venv/bin/pytest tests/ -v
```
Tests: `DataPreprocessor`, 18-feature extraction, evaluation metrics, PSI drift shift math, Risk insufficient-data edge case, RAG citations, and FastAPI endpoints.

### 2. NestJS Backend Unit & Supertest Suite (Jest)
```bash
cd /home/developer/Desktop/AI_Stock_Platform/apps/api
npm run test:unit
```
Tests: `AuthService`, `RiskService` fallback, `RolesGuard` RBAC (`USER` vs `ADMIN`), and Supertest HTTP endpoints (`HealthController`, `RiskController`, `AssistantController`).

### 3. Next.js Frontend Component Tests (Vitest)
```bash
cd /home/developer/Desktop/AI_Stock_Platform/apps/web
npm run test
```
Tests: Sidebar navigation rendering, authenticated user display, and Level 4 routes.

### 4. Full Live End-to-End Verification
```bash
cd /home/developer/Desktop/AI_Stock_Platform
npm test
```
Executes comprehensive API and route checks across Level 1, 2, 3, and 4 against running local servers.
