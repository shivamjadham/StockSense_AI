import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';
import { AddStockDto } from './dto/add-stock.dto';

@Injectable()
export class WatchlistsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForUser(userId: string) {
    return this.prisma.watchlist.findMany({
      where: { userId },
      include: {
        stocks: {
          include: {
            stock: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(watchlistId: string, userId: string) {
    const watchlist = await this.prisma.watchlist.findUnique({
      where: { id: watchlistId },
      include: {
        stocks: {
          include: {
            stock: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!watchlist) {
      throw new NotFoundException(`Watchlist not found.`);
    }

    if (watchlist.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this watchlist.');
    }

    return watchlist;
  }

  async create(userId: string, createWatchlistDto: CreateWatchlistDto) {
    const trimmedName = createWatchlistDto.name.trim();

    return this.prisma.watchlist.create({
      data: {
        name: trimmedName,
        userId,
      },
      include: {
        stocks: {
          include: {
            stock: true,
          },
        },
      },
    });
  }

  async addStock(watchlistId: string, userId: string, addStockDto: AddStockDto) {
    // 1. Verify watchlist ownership
    const watchlist = await this.findOneForUser(watchlistId, userId);

    // 2. Verify stock exists
    const stock = await this.prisma.stock.findUnique({
      where: { id: addStockDto.stockId },
    });

    if (!stock) {
      throw new NotFoundException(`Stock with ID "${addStockDto.stockId}" not found.`);
    }

    // 3. Check for duplicate stock in watchlist
    const existing = await this.prisma.watchlistStock.findUnique({
      where: {
        watchlistId_stockId: {
          watchlistId,
          stockId: addStockDto.stockId,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `Stock "${stock.symbol}" is already in this watchlist.`,
      );
    }

    // 4. Add stock
    await this.prisma.watchlistStock.create({
      data: {
        watchlistId,
        stockId: addStockDto.stockId,
      },
    });

    // Return updated watchlist
    return this.findOneForUser(watchlistId, userId);
  }

  async removeStock(watchlistId: string, stockId: string, userId: string) {
    // Verify watchlist ownership
    await this.findOneForUser(watchlistId, userId);

    const record = await this.prisma.watchlistStock.findUnique({
      where: {
        watchlistId_stockId: {
          watchlistId,
          stockId,
        },
      },
    });

    if (!record) {
      throw new NotFoundException('Stock is not in this watchlist.');
    }

    await this.prisma.watchlistStock.delete({
      where: { id: record.id },
    });

    return { message: 'Stock removed from watchlist successfully' };
  }

  async delete(watchlistId: string, userId: string) {
    // Verify watchlist ownership
    await this.findOneForUser(watchlistId, userId);

    await this.prisma.watchlist.delete({
      where: { id: watchlistId },
    });

    return { message: 'Watchlist deleted successfully' };
  }
}
