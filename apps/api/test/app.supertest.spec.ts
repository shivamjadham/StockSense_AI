import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { HealthController } from '../src/health/health.controller';
import { RiskController } from '../src/risk/risk.controller';
import { RiskService } from '../src/risk/risk.service';
import { AssistantController } from '../src/assistant/assistant.controller';
import { AssistantService } from '../src/assistant/assistant.service';
import { PrismaService } from '../src/database/prisma.service';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';

describe('Level 4 HTTP Controllers Integration (Supertest Isolated)', () => {
  let app: INestApplication;

  const mockPrisma = {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
  };
  const mockRiskService = {
    getStockRisk: jest.fn().mockResolvedValue({
      stock_id: 's1',
      symbol: 'RELIANCE',
      risk_level: 'MEDIUM',
      annualized_volatility_pct: 21.5,
    }),
    getPortfolioRisk: jest.fn().mockResolvedValue({
      portfolio_id: 'p1',
      concentration_score: 25,
      diversification_score: 75,
    }),
  };
  const mockAssistantService = {
    askQuestion: jest.fn().mockResolvedValue({
      question: 'Why is RELIANCE bullish?',
      answer: 'Grounded answer',
      sources_used: [{ source_type: 'RECOMMENDATION', title: 'RELIANCE Bullish' }],
    }),
    getUserHistory: jest.fn().mockResolvedValue([]),
    reindexKnowledgeBase: jest.fn().mockResolvedValue({ indexed_count: 48 }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController, RiskController, AssistantController],
      providers: [
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RiskService, useValue: mockRiskService },
        { provide: AssistantService, useValue: mockAssistantService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: any) => {
          const req = ctx.switchToHttp().getRequest();
          req.user = { userId: 'test-user-1', role: 'USER' };
          return true;
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns database connected status', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('GET /api/risk/stock/:stockId returns risk analysis', async () => {
    const res = await request(app.getHttpServer()).get('/api/risk/stock/s1?days=90').expect(200);
    expect(res.body.symbol).toBe('RELIANCE');
    expect(res.body.risk_level).toBe('MEDIUM');
  });

  it('POST /api/assistant/ask validates short questions with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/api/assistant/ask')
      .send({ question: 'hi' })
      .expect(400);
  });

  it('POST /api/assistant/ask returns grounded RAG response', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/assistant/ask')
      .send({ question: 'Why is RELIANCE bullish?' })
      .expect(200);
    expect(res.body.sources_used.length).toBe(1);
  });
});
