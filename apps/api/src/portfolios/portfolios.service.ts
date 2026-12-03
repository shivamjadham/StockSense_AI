import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TransactionType } from '@prisma/client';

@Injectable()
export class PortfoliosService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreatePortfolio(userId: string) {
    let portfolio = await this.prisma.portfolio.findFirst({
      where: { userId },
      include: {
        holdings: {
          include: {
            stock: true,
          },
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!portfolio) {
      portfolio = await this.prisma.portfolio.create({
        data: {
          userId,
          name: 'Main Equity Portfolio',
          cashBalance: 1000000.0, // ₹10,00,000 starting cash
        },
        include: {
          holdings: {
            include: {
              stock: true,
            },
          },
        },
      });
    }

    // Calculate aggregated metrics
    let totalInvested = 0;
    let totalCurrentValue = 0;

    const enrichedHoldings = portfolio.holdings.map((h) => {
      const currentPrice = h.stock.currentPrice || h.averageBuyPrice;
      const currentValue = Math.round(h.quantity * currentPrice * 100) / 100;
      const unrealizedPnL = Math.round((currentValue - h.totalInvested) * 100) / 100;
      const unrealizedPnLPct =
        h.totalInvested > 0
          ? Math.round((unrealizedPnL / h.totalInvested) * 10000) / 100
          : 0;

      totalInvested += h.totalInvested;
      totalCurrentValue += currentValue;

      return {
        ...h,
        currentPrice,
        currentValue,
        unrealizedPnL,
        unrealizedPnLPct,
      };
    });

    totalInvested = Math.round(totalInvested * 100) / 100;
    totalCurrentValue = Math.round(totalCurrentValue * 100) / 100;
    const totalUnrealizedPnL = Math.round((totalCurrentValue - totalInvested) * 100) / 100;
    const totalPortfolioValue = Math.round((portfolio.cashBalance + totalCurrentValue) * 100) / 100;

    // Calculate cumulative realized P&L from transaction ledger
    const transactions = await this.prisma.portfolioTransaction.findMany({
      where: { portfolioId: portfolio.id },
    });
    const totalRealizedPnL = Math.round(
      transactions.reduce((acc, t) => acc + (t.realizedPnL || 0), 0) * 100,
    ) / 100;

    return {
      id: portfolio.id,
      name: portfolio.name,
      userId: portfolio.userId,
      cashBalance: portfolio.cashBalance,
      totalInvested,
      totalCurrentValue,
      totalUnrealizedPnL,
      totalRealizedPnL,
      totalPortfolioValue,
      holdings: enrichedHoldings,
      createdAt: portfolio.createdAt,
      updatedAt: portfolio.updatedAt,
    };
  }

  async buyStock(userId: string, stockId: string, quantity: number, notes?: string) {
    if (quantity <= 0) {
      throw new BadRequestException('Purchase quantity must be greater than zero.');
    }

    const stock = await this.prisma.stock.findUnique({
      where: { id: stockId },
    });
    if (!stock) {
      throw new NotFoundException('Stock not found.');
    }

    // Get or initialize portfolio
    const portfolio = await this.getOrCreatePortfolio(userId);
    const pricePerShare = stock.currentPrice;
    const totalCost = Math.round(quantity * pricePerShare * 100) / 100;

    if (portfolio.cashBalance < totalCost) {
      throw new BadRequestException(
        `Insufficient virtual cash balance. Required: ₹${totalCost.toLocaleString('en-IN')}, Available: ₹${portfolio.cashBalance.toLocaleString('en-IN')}`,
      );
    }

    // Deduct cash from portfolio
    const updatedCash = Math.round((portfolio.cashBalance - totalCost) * 100) / 100;

    // Check existing holding
    const existingHolding = await this.prisma.portfolioHolding.findUnique({
      where: {
        portfolioId_stockId: {
          portfolioId: portfolio.id,
          stockId: stock.id,
        },
      },
    });

    if (existingHolding) {
      const newQuantity = existingHolding.quantity + quantity;
      const newTotalInvested = Math.round((existingHolding.totalInvested + totalCost) * 100) / 100;
      const newAvgBuyPrice = Math.round((newTotalInvested / newQuantity) * 100) / 100;

      await this.prisma.portfolioHolding.update({
        where: { id: existingHolding.id },
        data: {
          quantity: newQuantity,
          totalInvested: newTotalInvested,
          averageBuyPrice: newAvgBuyPrice,
        },
      });
    } else {
      await this.prisma.portfolioHolding.create({
        data: {
          portfolioId: portfolio.id,
          stockId: stock.id,
          quantity,
          averageBuyPrice: pricePerShare,
          totalInvested: totalCost,
        },
      });
    }

    // Record transaction
    await this.prisma.portfolioTransaction.create({
      data: {
        portfolioId: portfolio.id,
        stockId: stock.id,
        type: TransactionType.BUY,
        quantity,
        pricePerShare,
        totalAmount: totalCost,
        realizedPnL: 0,
        notes: notes || `Virtual purchase of ${quantity} shares of ${stock.symbol}`,
      },
    });

    // Update cash balance in DB
    await this.prisma.portfolio.update({
      where: { id: portfolio.id },
      data: { cashBalance: updatedCash },
    });

    return this.getOrCreatePortfolio(userId);
  }

  async sellStock(userId: string, stockId: string, quantity: number, notes?: string) {
    if (quantity <= 0) {
      throw new BadRequestException('Sell quantity must be greater than zero.');
    }

    const stock = await this.prisma.stock.findUnique({
      where: { id: stockId },
    });
    if (!stock) {
      throw new NotFoundException('Stock not found.');
    }

    const portfolio = await this.getOrCreatePortfolio(userId);

    const holding = await this.prisma.portfolioHolding.findUnique({
      where: {
        portfolioId_stockId: {
          portfolioId: portfolio.id,
          stockId: stock.id,
        },
      },
    });

    if (!holding || holding.quantity < quantity) {
      throw new BadRequestException(
        `Insufficient shares to execute sell order. You hold ${holding?.quantity || 0} shares, requested: ${quantity}.`,
      );
    }

    const pricePerShare = stock.currentPrice;
    const saleProceeds = Math.round(quantity * pricePerShare * 100) / 100;
    const costBasisOfSoldShares = Math.round(quantity * holding.averageBuyPrice * 100) / 100;
    const realizedPnL = Math.round((saleProceeds - costBasisOfSoldShares) * 100) / 100;

    // Credit cash
    const updatedCash = Math.round((portfolio.cashBalance + saleProceeds) * 100) / 100;

    if (holding.quantity === quantity) {
      // Liquidate position entirely
      await this.prisma.portfolioHolding.delete({
        where: { id: holding.id },
      });
    } else {
      const remainingQty = holding.quantity - quantity;
      const remainingTotalInvested = Math.round((holding.totalInvested - costBasisOfSoldShares) * 100) / 100;

      await this.prisma.portfolioHolding.update({
        where: { id: holding.id },
        data: {
          quantity: remainingQty,
          totalInvested: remainingTotalInvested,
        },
      });
    }

    // Record sell transaction
    await this.prisma.portfolioTransaction.create({
      data: {
        portfolioId: portfolio.id,
        stockId: stock.id,
        type: TransactionType.SELL,
        quantity,
        pricePerShare,
        totalAmount: saleProceeds,
        realizedPnL,
        notes: notes || `Virtual sale of ${quantity} shares of ${stock.symbol} (Realized P&L: ₹${realizedPnL})`,
      },
    });

    await this.prisma.portfolio.update({
      where: { id: portfolio.id },
      data: { cashBalance: updatedCash },
    });

    return this.getOrCreatePortfolio(userId);
  }

  async getTransactions(userId: string) {
    const portfolio = await this.getOrCreatePortfolio(userId);

    const transactions = await this.prisma.portfolioTransaction.findMany({
      where: { portfolioId: portfolio.id },
      include: {
        stock: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return transactions.map((t) => ({
      ...t,
      price: t.pricePerShare,
      realizedPnl: t.realizedPnL,
    }));
  }

  async addVirtualFunds(userId: string, amount: number, notes?: string) {
    if (!Number.isFinite(amount) || amount < 100 || amount > 10000000) {
      throw new BadRequestException('Virtual fund deposit must be between ₹100 and ₹1,00,00,000.');
    }

    const roundedAmount = Math.round(amount * 100) / 100;
    const portfolio = await this.getOrCreatePortfolio(userId);

    await this.prisma.$transaction(async (tx) => {
      await tx.portfolio.update({
        where: { id: portfolio.id },
        data: {
          cashBalance: { increment: roundedAmount },
        },
      });

      await tx.portfolioTransaction.create({
        data: {
          portfolioId: portfolio.id,
          stockId: null,
          type: TransactionType.DEPOSIT,
          quantity: 0,
          pricePerShare: 1,
          totalAmount: roundedAmount,
          realizedPnL: 0,
          notes:
            notes?.trim() ||
            `Virtual funds added for paper trading (+₹${roundedAmount.toLocaleString('en-IN')})`,
        },
      });
    });

    return this.getOrCreatePortfolio(userId);
  }
}
