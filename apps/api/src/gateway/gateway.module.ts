import { Module, Global } from '@nestjs/common';
import { MarketGateway } from './market.gateway';
import { DatabaseModule } from '../database/database.module';

@Global()
@Module({
  imports: [DatabaseModule],
  providers: [MarketGateway],
  exports: [MarketGateway],
})
export class GatewayModule {}
