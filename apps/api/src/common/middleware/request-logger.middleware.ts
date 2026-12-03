import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { appMetricsStore } from '../monitoring/metrics-store';
import { sanitizeSensitiveText } from '../utils/log-sanitizer';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const start = performance.now();
    const { method, originalUrl } = req;

    res.on('finish', () => {
      const latencyMs = performance.now() - start;
      const status = res.statusCode;
      appMetricsStore.recordRequest(method, originalUrl, status, latencyMs);

      const logPayload = JSON.stringify({
        timestamp: new Date().toISOString(),
        method,
        path: sanitizeSensitiveText(originalUrl.split('?')[0]),
        statusCode: status,
        latencyMs: Math.round(latencyMs * 100) / 100,
      });

      if (status >= 500) {
        this.logger.error(logPayload);
      } else if (status >= 400) {
        this.logger.warn(logPayload);
      }
    });

    next();
  }
}
