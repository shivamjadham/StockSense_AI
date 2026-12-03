# StockSense AI — Level 4 Security Guide

## 1. Implemented Protections
1. **Secure HTTP Headers (`helmet`):** Configured in `apps/api/src/main.ts` (`x-powered-by` disabled, cross-origin resource policy configured).
2. **API Rate Limiting (`@nestjs/throttler`):** Global rate limit (180 requests/min per IP) with tighter limits (20 requests/min) on `/api/auth/register` and `/api/auth/login` to defend against brute-force login attempts.
3. **JWT Secret Hygiene:** Removed hardcoded JWT fallback secret strings in `JwtStrategy` and `AuthService`. Application requires `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` from environment variables.
4. **Refresh Token Security:** Refresh tokens are hashed with `bcryptjs` before storing in PostgreSQL and cleared on `/api/auth/logout`.
5. **Role-Based Access Control (RBAC):** Added `@Roles(...)` decorator and `RolesGuard` (`apps/api/src/common/guards/roles.guard.ts`). Sensitive admin mutations (e.g., `POST /api/ai/models/:modelId/activate`) require `Role.ADMIN`.
6. **Request Validation:** Global `ValidationPipe` strips unrecognized properties (`whitelist: true`) and validates DTO schemas cleanly.
7. **Dynamic CORS:** `CORS_ORIGIN` environment variable controls allowed origins cleanly.
8. **Log & Error Secret Redaction:** `sanitizeSensitiveText` in `log-sanitizer.ts` and `HttpExceptionFilter` masks `postgresql://user:pass@`, `Bearer <token>`, and credential fields before writing error logs or returning responses. Production mode masks internal 500 stack details.
9. **User Data Isolation:** Portfolio, Watchlists, Alerts, Notifications, and `RagQueryLog` queries strictly filter by authenticated `userId`.
10. **`.env` & Backup Protection:** `.gitignore` excludes `.env`, `backups/`, `*.dump`, `mlflow.db`, and `logs/`. `.env.example` contains placeholder values only.
