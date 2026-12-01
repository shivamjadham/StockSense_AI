# StockSense AI — System Architecture (Level 3)

This document provides a detailed architectural breakdown of **StockSense AI — Level 3 (Advanced AI/ML)**.

---

## 1. High-Level Architecture Overview

StockSense AI follows an enterprise distributed monorepo architecture with an independent Python AI/ML microservice, background job workers, asynchronous queues, real-time bidirectional streaming, and dual-database safety:

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Port 3000)"]
        Browser["User Web Browser"]
        NextApp["Next.js 14 App Router"]
        Charts["Lightweight Charts & Recharts"]
        SocketClient["Socket.IO Client Stream"]
        ApiClient["Centralized ApiService"]
        ReduxStore["Redux Toolkit Global State"]
        
        Browser --> NextApp
        NextApp --> Charts
        NextApp --> SocketClient
        NextApp --> ApiClient
        NextApp --> ReduxStore
    end

    subgraph Server ["Backend API Gateway (Port 8000)"]
        NestApp["NestJS Application Core"]
        GlobalPipes["Validation Pipes & Exception Filters"]
        JwtGuard["Passport JWT Authentication Guard"]
        WebSocketGateway["MarketGateway (Socket.IO)"]
        
        subgraph AppModules ["Functional Modules"]
            StocksMod["Stocks & Technical Analysis Module"]
            PortfolioMod["Virtual Portfolio & Ledger Module"]
            NewsMod["Financial News Module"]
            AlertsMod["Price Alerts & Evaluation Module"]
            NotifMod["Notifications Module"]
            QueueMod["Queue & Background Job Worker"]
            AiMod["AiModule (Gateway to Python ML Service)"]
        end
        
        PrismaClient["Prisma ORM Client"]

        NestApp --> GlobalPipes
        GlobalPipes --> JwtGuard
        JwtGuard --> AppModules
        WebSocketGateway <--> AppModules
        AppModules --> PrismaClient
    end

    subgraph AIML_Microservice ["Python AI/ML Microservice (Port 8001)"]
        FastAPI["FastAPI Application"]
        Predictor["PredictorService"]
        Trainer["ModelTrainerService"]
        Sentiment["SentimentService (FinBERT)"]
        Recommender["RecommendationService"]
        ShapEngine["ShapExplainabilityService"]

        FastAPI --> Predictor
        FastAPI --> Trainer
        FastAPI --> Sentiment
        FastAPI --> Recommender
        FastAPI --> ShapEngine
    end

    subgraph QueueLayer ["Background & Cache Layer (Port 6379)"]
        Redis["Local Redis Server (redis://localhost:6379)"]
        BullQueue["BullMQ Queue ('stocksense-market-queue')"]
        BullWorker["BullMQ Worker (Concurrency: 2)"]
        
        QueueMod <--> BullQueue
        BullQueue <--> Redis
        BullWorker <--> Redis
        BullWorker --> AlertsMod
    end

    subgraph Data ["Persistence Layer (Port 5432)"]
        PostgresL3["PostgreSQL 16 Database
        (stocksense_level3_db - 17 relational tables)"]
        PrismaClient --> PostgresL3
        Predictor --> PostgresL3
        Trainer --> PostgresL3
        Sentiment --> PostgresL3
        Recommender --> PostgresL3
        ShapEngine --> PostgresL3
    end

    ApiClient -- "HTTP / REST + Bearer JWT" --> NestApp
    SocketClient -- "Duplex WebSocket (stock rooms / user rooms)" --> WebSocketGateway
    AiMod -- "HTTP / REST (Port 8001)" --> FastAPI
```

---

## 2. Microservice Communication Protocols

1. **Client to NestJS API Gateway:** REST JSON over HTTP on port 8000, authenticated via `Bearer <JWT_ACCESS_TOKEN>`.
2. **NestJS Gateway to Python FastAPI AI Service:** Internal high-speed HTTP communication on port 8001 (`http://localhost:8001/api/v1/ai/*`).
3. **Database Access:**
   - Both NestJS and FastAPI connect directly to `stocksense_level3_db` on port 5432.
   - NestJS uses Prisma ORM with connection pooling.
   - FastAPI uses `psycopg2` with `RealDictCursor`.
4. **Resilience & Fallback:**
   - If FastAPI is offline or restarting, NestJS serves cached historical predictions from PostgreSQL without crashing.
   - If FinBERT transformer weights are offline, the Python microservice smoothly uses an expert financial domain lexicon.
