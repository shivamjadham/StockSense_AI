import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { StocksModule } from './stocks/stocks.module';
import { WatchlistsModule } from './watchlists/watchlists.module';
import { HealthModule } from './health/health.module';
import { PortfoliosModule } from './portfolios/portfolios.module';
import { NewsModule } from './news/news.module';
import { AlertsModule } from './alerts/alerts.module';
import { NotificationsModule } from './notifications/notifications.module';
import { QueueModule } from './queue/queue.module';
import { GatewayModule } from './gateway/gateway.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    DatabaseModule,
    AuthModule,
    UsersModule,
    StocksModule,
    WatchlistsModule,
    HealthModule,
    PortfoliosModule,
    NewsModule,
    AlertsModule,
    NotificationsModule,
    QueueModule,
    GatewayModule,
    AiModule,
  ],
})
export class AppModule {}
