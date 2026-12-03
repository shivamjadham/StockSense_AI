import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly aiServiceUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8001';
  }

  async askQuestion(userId: string, question: string, stockId?: string) {
    try {
      const res = await fetch(`${this.aiServiceUrl}/api/v1/rag/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          question,
          stock_id: stockId || null,
          top_k: 5,
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `FastAPI HTTP ${res.status}`);
      }
      return res.json();
    } catch (error: any) {
      this.logger.warn(`RAG FastAPI call failed: ${error.message}`);
      throw new BadRequestException(`AI Research Assistant unavailable: ${error.message}`);
    }
  }

  async reindexKnowledgeBase() {
    const res = await fetch(`${this.aiServiceUrl}/api/v1/rag/reindex`, {
      method: 'POST',
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      throw new BadRequestException(`Failed to reindex RAG documents (HTTP ${res.status})`);
    }
    return res.json();
  }

  async getUserHistory(userId: string) {
    // Strictly isolate history per authenticated userId
    return this.prisma.ragQueryLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        stock: {
          select: { id: true, symbol: true, companyName: true },
        },
      },
    });
  }
}
