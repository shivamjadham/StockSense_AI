import { Module } from '@nestjs/common';
import { QueueService } from './queue.service';
import { QueueController } from './queue.controller';
import { AlertsModule } from '../alerts/alerts.module';
import { StocksModule } from '../stocks/stocks.module';

@Module({
  imports: [AlertsModule, StocksModule],
  controllers: [QueueController],
  providers: [QueueService],
  exports: [QueueService],
})
export class QueueModule {}
