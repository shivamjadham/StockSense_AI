import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { NewsCategory, Prisma } from '@prisma/client';

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(category?: string, query?: string, symbol?: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const where: Prisma.FinancialNewsWhereInput = {};

    if (category && Object.values(NewsCategory).includes(category.toUpperCase() as NewsCategory)) {
      where.category = category.toUpperCase() as NewsCategory;
    }

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { summary: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (symbol) {
      where.relatedSymbols = { has: symbol.toUpperCase() };
    }

    const [articles, total] = await Promise.all([
      this.prisma.financialNews.findMany({
        where,
        skip,
        take: limit,
        orderBy: { publishedAt: 'desc' },
      }),
      this.prisma.financialNews.count({ where }),
    ]);

    return {
      articles,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      isSampleData: true,
      notice: 'Financial news metadata curated for research. No full copyrighted articles stored.',
    };
  }

  async findById(id: string) {
    const article = await this.prisma.financialNews.findUnique({
      where: { id },
    });
    if (!article) {
      throw new NotFoundException('News article not found.');
    }
    return article;
  }
}
