import { Controller, Get, Header, Optional, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { appMetricsStore } from '../common/monitoring/metrics-store';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly queueService?: QueueService,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check API and Database Health Status' })
  @ApiResponse({ status: 200, description: 'Service health status' })
  async checkHealth() {
    let dbStatus: 'connected' | 'disconnected' = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'disconnected';
    }

    return {
      status: dbStatus === 'connected' ? 'ok' : 'degraded',
      service: 'StockSense AI Backend API',
      version: '1.4.0',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      environment: process.env.NODE_ENV || 'development',
    };
  }

  @Get('detailed')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Detailed observability diagnostics (DB, Redis, BullMQ, FastAPI AI, Logs)' })
  @ApiResponse({ status: 200, description: 'Full multi-service health snapshot' })
  async checkDetailedHealth() {
    const dbStart = performance.now();
    let dbStatus = 'disconnected';
    let currentDatabase = 'unknown';
    try {
      const dbRes: any = await this.prisma.$queryRaw`SELECT current_database()`;
      dbStatus = 'connected';
      currentDatabase = dbRes?.[0]?.current_database || 'unknown';
    } catch {
      dbStatus = 'disconnected';
    }
    const dbLatencyMs = Math.round((performance.now() - dbStart) * 100) / 100;

    const queueStatus = this.queueService
      ? await this.queueService.getQueueStatus()
      : { redisAvailable: false, status: 'UNKNOWN', jobCounts: {} };

    const aiUrl = this.configService?.get<string>('AI_SERVICE_URL') || 'http://localhost:8001';
    const aiStart = performance.now();
    let aiStatus: any = { status: 'offline' };
    try {
      const res = await fetch(`${aiUrl}/api/v1/health`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        aiStatus = await res.json();
      }
    } catch {
      aiStatus = { status: 'offline' };
    }
    const aiLatencyMs = Math.round((performance.now() - aiStart) * 100) / 100;

    const mem = process.memoryUsage();
    const httpMetrics = appMetricsStore.getStats();

    return {
      overallStatus: dbStatus === 'connected' && aiStatus.status === 'healthy' ? 'HEALTHY' : 'DEGRADED',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: {
        rss: Math.round(mem.rss / 1048576),
        heapUsed: Math.round(mem.heapUsed / 1048576),
      },
      database: {
        status: dbStatus,
        currentDatabase,
        latencyMs: dbLatencyMs,
      },
      redisAndQueue: queueStatus,
      aiMicroservice: {
        ...aiStatus,
        latencyMs: aiLatencyMs,
      },
      httpObservability: httpMetrics,
    };
  }
}

@ApiTags('Monitoring')
@Controller('metrics')
export class MetricsController {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly queueService?: QueueService,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4')
  @ApiOperation({ summary: 'Prometheus-compatible metrics exposition endpoint' })
  async getPrometheusMetrics(): Promise<string> {
    let dbUp = 0;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbUp = 1;
    } catch {
      dbUp = 0;
    }

    const q = this.queueService ? await this.queueService.getQueueStatus() : null;
    const redisUp = q?.redisAvailable ? 1 : 0;

    const aiUrl = this.configService?.get<string>('AI_SERVICE_URL') || 'http://localhost:8001';
    let aiUp = 0;
    try {
      const r = await fetch(`${aiUrl}/api/v1/health`, { signal: AbortSignal.timeout(1500) });
      if (r.ok) aiUp = 1;
    } catch {
      aiUp = 0;
    }

    const stats = appMetricsStore.getStats();
    const memRss = process.memoryUsage().rss;

    return [
      '# HELP stocksense_api_up NestJS API availability',
      '# TYPE stocksense_api_up gauge',
      'stocksense_api_up 1',
      '# HELP stocksense_db_connected PostgreSQL connection status (1=up, 0=down)',
      '# TYPE stocksense_db_connected gauge',
      `stocksense_db_connected ${dbUp}`,
      '# HELP stocksense_redis_connected Redis availability (1=up, 0=down)',
      '# TYPE stocksense_redis_connected gauge',
      `stocksense_redis_connected ${redisUp}`,
      '# HELP stocksense_ai_service_up FastAPI AI service availability (1=up, 0=down)',
      '# TYPE stocksense_ai_service_up gauge',
      `stocksense_ai_service_up ${aiUp}`,
      '# HELP stocksense_http_requests_total Total HTTP requests processed by NestJS',
      '# TYPE stocksense_http_requests_total counter',
      `stocksense_http_requests_total ${stats.totalRequests}`,
      '# HELP stocksense_http_errors_total Total 4xx/5xx HTTP errors',
      '# TYPE stocksense_http_errors_total counter',
      `stocksense_http_errors_total ${stats.totalErrors}`,
      '# HELP stocksense_http_avg_latency_ms Average HTTP request latency in ms',
      '# TYPE stocksense_http_avg_latency_ms gauge',
      `stocksense_http_avg_latency_ms ${stats.avgLatencyMs}`,
      '# HELP stocksense_process_resident_memory_bytes NestJS RSS memory in bytes',
      '# TYPE stocksense_process_resident_memory_bytes gauge',
      `stocksense_process_resident_memory_bytes ${memRss}`,
      '',
    ].join('\n');
  }
}
