import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PortfoliosService } from './portfolios.service';
import { PrismaService } from '../database/prisma.service';
import { TransactionType } from '@prisma/client';

describe('PortfoliosService - Virtual Funds Deposit (Unit Tests)', () => {
  let service: PortfoliosService;

  const mockTx = {
    portfolio: { update: jest.fn() },
    portfolioTransaction: { create: jest.fn() },
  };

  const mockPrisma = {
    portfolio: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    portfolioTransaction: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
    },
    $transaction: jest.fn(async (cb: any) => cb(mockTx)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfoliosService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PortfoliosService>(PortfoliosService);
  });

  it('rejects deposit below ₹100 or above ₹1,00,00,000 with BadRequestException', async () => {
    await expect(service.addVirtualFunds('user-1', 50)).rejects.toThrow(BadRequestException);
    await expect(service.addVirtualFunds('user-1', 20000000)).rejects.toThrow(BadRequestException);
  });

  it('increments cash balance and logs a DEPOSIT transaction cleanly', async () => {
    mockPrisma.portfolio.findFirst
      .mockResolvedValueOnce({
        id: 'port-1',
        name: 'Main Equity Portfolio',
        userId: 'user-1',
        cashBalance: 1000000,
        holdings: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .mockResolvedValueOnce({
        id: 'port-1',
        name: 'Main Equity Portfolio',
        userId: 'user-1',
        cashBalance: 1050000,
        holdings: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });

    const updated = await service.addVirtualFunds('user-1', 50000, 'Preset top-up');
    expect(mockTx.portfolio.update).toHaveBeenCalledWith({
      where: { id: 'port-1' },
      data: { cashBalance: { increment: 50000 } },
    });
    expect(mockTx.portfolioTransaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        portfolioId: 'port-1',
        stockId: null,
        type: TransactionType.DEPOSIT,
        totalAmount: 50000,
      }),
    });
    expect(updated.cashBalance).toBe(1050000);
  });
});
