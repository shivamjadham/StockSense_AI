import * as fs from 'fs';
import * as path from 'path';
import { sanitizeSensitiveText } from '../utils/log-sanitizer';

export interface ErrorEventEntry {
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  latencyMs: number;
  message?: string;
}

class AppMetricsStore {
  private totalRequests = 0;
  private totalErrors = 0;
  private cumulativeLatencyMs = 0;
  private readonly recentErrors: ErrorEventEntry[] = [];
  private readonly logDir = path.resolve(process.cwd(), 'logs');
  private readonly errorLogFile = path.join(this.logDir, 'api-errors.log');

  recordRequest(method: string, reqPath: string, statusCode: number, latencyMs: number, message?: string) {
    this.totalRequests += 1;
    this.cumulativeLatencyMs += latencyMs;

    if (statusCode >= 400) {
      this.totalErrors += 1;
      const entry: ErrorEventEntry = {
        timestamp: new Date().toISOString(),
        method,
        path: reqPath.split('?')[0],
        statusCode,
        latencyMs: Math.round(latencyMs * 100) / 100,
        message: message ? sanitizeSensitiveText(message) : undefined,
      };
      this.recentErrors.unshift(entry);
      if (this.recentErrors.length > 50) {
        this.recentErrors.pop();
      }
      try {
        if (!fs.existsSync(this.logDir)) {
          fs.mkdirSync(this.logDir, { recursive: true });
        }
        fs.appendFileSync(this.errorLogFile, JSON.stringify(entry) + '\n');
      } catch {
        // Non-blocking file log write
      }
    }
  }

  getStats() {
    return {
      totalRequests: this.totalRequests,
      totalErrors: this.totalErrors,
      avgLatencyMs:
        this.totalRequests > 0 ? Math.round((this.cumulativeLatencyMs / this.totalRequests) * 100) / 100 : 0,
      recentErrors: [...this.recentErrors.slice(0, 15)],
    };
  }
}

export const appMetricsStore = new AppMetricsStore();
