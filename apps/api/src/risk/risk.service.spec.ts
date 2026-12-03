import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RiskService } from './risk.service';
import { PrismaService } from '../database/prisma.service';
import { PortfoliosService } from '../portfolios/portfolios.service';

describe('RiskService (Isolated Unit Tests)', () => {
  let service: RiskService;
  const mockPrisma = {
    stock: { findUnique: jest.fn() },
    riskAnalysis: { findFirst: jest.fn() },
    portfolioRiskSnapshot: { findFirst: jest.fn() },
  };
  const mockPortfolios = { getOrCreatePortfolio: jest.fn() };
  const mockConfig = { get: jest.fn().mockReturnValue('http://localhost:8001') };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RiskService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PortfoliosService, useValue: mockPortfolios },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<RiskService>(RiskService);
  });

  it('throws NotFoundException when stock does not exist', async () => {
    mockPrisma.stock.findUnique.mockResolvedValue(null);
    await expect(service.getStockRisk('missing-id')).rejects.toThrow(NotFoundException);
  });

  it('falls back to cached DB RiskAnalysis if FastAPI is unreachable', async () => {
    mockPrisma.stock.findUnique.mockResolvedValue({ id: 's1', symbol: 'TCS', companyName: 'TCS', isSampleData: true });
    const origFetch = global.fetch;
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNREFUSED')) as any;
    mockPrisma.riskAnalysis.findFirst.mockResolvedValue({
      stockId: 's1',
      calculationPeriodDays: 90,
      dataPointsUsed: 65,
      historicalVolatility: 1.2,
      annualizedVolatility: 19.05,
      maxDrawdown: -6.4,
      sharpeRatio: 1.4,
      beta: 0.92,
      var95: -1.8,
      var99: -2.9,
      riskLevel: 'LOW',
      benchmarkUsed: 'Equal-Weighted Proxy',
      assumptions: { window: 65 },
      calculatedAt: new Date('2026-12-01T10:00:00Z'),
    });

    const result = await service.getStockRisk('s1', 90);
    expect(result.symbol).toBe('TCS');
    expect(result.risk_level).toBe('LOW');
    global.fetch = origFetch;
  });
});
