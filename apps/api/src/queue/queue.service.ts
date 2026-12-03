
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { ConfigService } from '@nestjs/config';
import { AlertsService } from '../alerts/alerts.service';
import { StocksService } from '../stocks/stocks.service';

export const MARKET_QUEUE_NAME = 'stocksense-market-queue';

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private redisConnection: IORedis | null = null;
  private marketQueue: Queue | null = null;
  private worker: Worker | null = null;
  private isRedisAvailable = false;
  private intervalTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly alertsService: AlertsService,
    private readonly stocksService: StocksService,
  ) {}

  async onModuleInit() {
    const redisUrl = this.configService.get<string>('REDIS_URL');
    const redisHost =
      this.configService.get<string>('REDIS_HOST') || 'localhost';
    const redisPort =
      Number(this.configService.get<number>('REDIS_PORT')) || 6379;

    const connectionOptions = {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      retryStrategy: (times: number) => {
        if (times > 3) {
          this.logger.warn(
            'Redis retry limit reached. Operating in local queue fallback mode.',
          );
          return null;
        }
        return Math.min(times * 1000, 3000);
      },
    };

    try {
      // Use REDIS_URL for hosted Redis (Upstash).
      // Otherwise, use REDIS_HOST and REDIS_PORT for local Redis.
      this.redisConnection = redisUrl
        ? new IORedis(redisUrl, connectionOptions)
        : new IORedis({
            host: redisHost,
            port: redisPort,
            ...connectionOptions,
          });

      this.redisConnection.on('connect', () => {
        this.isRedisAvailable = true;
        this.logger.log(
          `Connected to Redis using ${
            redisUrl ? 'REDIS_URL' : `${redisHost}:${redisPort}`
          }`,
        );
      });

      this.redisConnection.on('error', (err) => {
        this.isRedisAvailable = false;
        this.logger.warn(
          `Redis connection notice: ${err.message}. Graceful fallback active.`,
        );
      });

      await this.redisConnection.connect().catch((e) => {
        this.logger.warn(
          `Initial Redis connection failed: ${e.message}. System continues in fallback mode.`,
        );
      });

      if (this.isRedisAvailable && this.redisConnection) {
        this.marketQueue = new Queue(MARKET_QUEUE_NAME, {
          connection: this.redisConnection,
          defaultJobOptions: {
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 1500,
            },
            removeOnComplete: 100,
            removeOnFail: 50,
          },
        });

        this.worker = new Worker(
          MARKET_QUEUE_NAME,
          async (job: Job) => {
            return this.processJob(job);
          },
          {
            connection: this.redisConnection,
            concurrency: 2,
          },
        );

        this.worker.on('completed', (job) => {
          this.logger.log(
            `Job [${job.name}] #${job.id} completed successfully.`,
          );
        });

        this.worker.on('failed', (job, err) => {
          this.logger.error(
            `Job [${job?.name}] #${job?.id} failed: ${err.message}`,
          );
        });

        this.logger.log('BullMQ Queue & Worker initialized.');
      }
    } catch (err: any) {
      this.logger.warn(
        `Queue initialization caught error: ${err.message}. Fallback enabled.`,
      );
    }

    // Evaluate active alerts every 30 seconds.
    this.intervalTimer = setInterval(() => {
      void this.dispatchAlertCheckJob();
    }, 30000);
  }

  async onModuleDestroy() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
    }

    if (this.worker) {
      await this.worker.close();
    }

    if (this.marketQueue) {
      await this.marketQueue.close();
    }

    if (this.redisConnection) {
      this.redisConnection.disconnect();
    }

    this.logger.log('Queue and worker stopped.');
  }

  private async processJob(job: Job) {
    if (job.name === 'evaluate-alerts') {
      const summary = await this.alertsService.evaluateActiveAlerts();
      return {
        action: 'evaluate-alerts',
        summary,
        timestamp: new Date(),
      };
    }

    return { status: 'unknown_job' };
  }

  async dispatchAlertCheckJob() {
    if (this.isRedisAvailable && this.marketQueue) {
      try {
        await this.marketQueue.add(
          'evaluate-alerts',
          { timestamp: Date.now() },
          { jobId: `eval-${Date.now()}` },
        );
      } catch (err: any) {
        this.logger.warn(
          `Queue dispatch failed: ${err.message}. Running direct fallback.`,
        );
        await this.alertsService.evaluateActiveAlerts();
      }
    } else {
      await this.alertsService.evaluateActiveAlerts();
    }
  }

  async getQueueStatus() {
    let jobCounts = null;

    if (this.isRedisAvailable && this.marketQueue) {
      jobCounts = await this.marketQueue.getJobCounts();
    }

    return {
      redisAvailable: this.isRedisAvailable,
      queueName: MARKET_QUEUE_NAME,
      jobCounts: jobCounts || {
        active: 0,
        completed: 0,
        failed: 0,
        delayed: 0,
        waiting: 0,
      },
      status: this.isRedisAvailable ? 'ONLINE' : 'FALLBACK_LOCAL',
    };
  }
}
