# StockSense AI — Level 4 CI/CD Guide (GitHub Actions)

## 1. What Is CI/CD?
**Continuous Integration (CI)** automatically runs checks every time code is pushed or a Pull Request is opened on GitHub. It catches TypeScript mistakes, broken builds, or failing tests before bad code reaches the main branch.

**Workflow File:** [ci.yml](file:///home/developer/Desktop/AI_Stock_Platform/.github/workflows/ci.yml)

---

## 2. Pipeline Jobs (100% Free `ubuntu-latest` Runners)
1. **`frontend-ci`:**
   - Installs dependencies with `npm ci`.
   - Builds `@stocksense/shared-types`.
   - Runs TypeScript check (`tsc --noEmit`), Vitest component tests, and `next build`.
2. **`backend-ci`:**
   - Generates Prisma Client (`prisma generate`).
   - Runs isolated NestJS Jest + Supertest unit tests (`npm run test:unit`).
   - Compiles NestJS (`nest build`) and checks high-severity dependency advisories (`npm audit`).
3. **`python-ai-ci`:**
   - Installs CPU-only PyTorch and `ai-service/requirements.txt`.
   - Runs isolated Pytest unit tests (`pytest tests/test_level4_services.py -k "not test_api_"`).

> **Database Safety in CI:** CI never connects to your local PostgreSQL (`stocksense_db`, `stocksense_level3_db`, or `stocksense_level4_db`) and never deploys to paid cloud hosts.

---

## 3. Running Equivalent Checks Locally
```bash
npm run build:types
npx --workspace=@stocksense/web tsc --noEmit
npm --workspace=@stocksense/web run test
npm run build:web
npm --workspace=@stocksense/api run test:unit
npm run build:api
cd ai-service && PYTHONPATH=. .venv/bin/pytest tests/test_level4_services.py -k "not test_api_" -v
```
