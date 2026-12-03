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
      articles: articles.map((a) => ({
        ...a,
        symbols: a.relatedSymbols,
      })),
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
      include: {
        sentiments: {
          orderBy: { analyzedAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!article) {
      throw new NotFoundException('News article not found.');
    }

    const latestSentiment = article.sentiments?.[0] || null;
    return {
      id: article.id,
      title: article.title,
      summary: article.summary,
      aiSummary: article.summary,
      content: null,
      isFullContentRestricted: true,
      copyrightNotice:
        `Full article text is copyright of ${article.source} and is not mirrored in StockSense AI. Below is an AI-curated research summary with direct attribution to the original publisher.`,
      source: article.source,
      url: article.url,
      category: article.category,
      relatedSymbols: article.relatedSymbols,
      symbols: article.relatedSymbols,
      publishedAt: article.publishedAt,
      createdAt: article.createdAt,
      sentiment: latestSentiment,
      isSampleData: true,
    };
  }
}
