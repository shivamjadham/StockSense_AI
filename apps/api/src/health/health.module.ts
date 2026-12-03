import { Module } from '@nestjs/common';
import { HealthController, MetricsController } from './health.controller';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [QueueModule],
  controllers: [HealthController, MetricsController],
})
export class HealthModule {}
