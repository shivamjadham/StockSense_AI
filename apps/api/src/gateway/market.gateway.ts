import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class MarketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MarketGateway.name);
  private simulationInterval: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  afterInit() {
    this.logger.log('📡 Market WebSocket Gateway initialized');
    this.startPriceSimulation();
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    client.emit('connectionAck', {
      status: 'connected',
      message: 'Connected to StockSense AI Market Stream',
      timestamp: new Date().toISOString(),
      isSampleData: true,
    });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribeStock')
  handleSubscribeStock(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { symbol: string } | string,
  ) {
    const symbol = typeof payload === 'string' ? payload : payload?.symbol;
    if (!symbol) return;
    const room = `stock:${symbol.toUpperCase()}`;
    client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);
    return { event: 'subscribed', symbol: symbol.toUpperCase() };
  }

  @SubscribeMessage('unsubscribeStock')
  handleUnsubscribeStock(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { symbol: string } | string,
  ) {
    const symbol = typeof payload === 'string' ? payload : payload?.symbol;
    if (!symbol) return;
    const room = `stock:${symbol.toUpperCase()}`;
    client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);
    return { event: 'unsubscribed', symbol: symbol.toUpperCase() };
  }

  @SubscribeMessage('joinUser')
  handleJoinUser(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId: string } | string,
  ) {
    const userId = typeof payload === 'string' ? payload : payload?.userId;
    if (!userId) return;
    const room = `user:${userId}`;
    client.join(room);
    this.logger.log(`User ${userId} (client ${client.id}) subscribed to personal notifications`);
    return { event: 'userJoined', userId };
  }

  // Emits real-time notification to a specific user
  notifyUser(userId: string, notification: any) {
    if (this.server) {
      this.server.to(`user:${userId}`).emit('notification', notification);
      this.logger.log(`Pushed notification to user:${userId}`);
    }
  }

  // Broadcasts a price update to all subscribers of a stock
  broadcastPriceUpdate(stockUpdate: {
    symbol: string;
    currentPrice: number;
    change: number;
    changePercent: number;
    timestamp: string;
  }) {
    if (!this.server) return;
    this.server.to(`stock:${stockUpdate.symbol}`).emit('stockPriceUpdate', stockUpdate);
    this.server.emit('marketPriceTick', stockUpdate);
  }

  // Subtle realistic price simulation for demonstration during development
  private startPriceSimulation() {
    this.simulationInterval = setInterval(async () => {
      try {
        const stocks = await this.prisma.stock.findMany({ take: 15 });
        if (stocks.length === 0) return;

        // Pick 2-3 random stocks to update slightly (±0.05% to ±0.2%)
        const sampleCount = Math.min(3, stocks.length);
        const shuffled = [...stocks].sort(() => 0.5 - Math.random()).slice(0, sampleCount);

        for (const stock of shuffled) {
          const deltaPct = (Math.random() - 0.49) * 0.003; // ~0.15% max move
          const newPrice = Math.round((stock.currentPrice * (1 + deltaPct)) * 100) / 100;
          const prevClose = stock.currentPrice - stock.change || stock.currentPrice;
          const priceDiff = Math.round((newPrice - prevClose) * 100) / 100;
          const changePercent = Math.round((priceDiff / (prevClose || 1)) * 10000) / 100;

          // Update DB
          await this.prisma.stock.update({
            where: { id: stock.id },
            data: {
              currentPrice: newPrice,
              change: priceDiff,
              changePercent: changePercent,
              dayHigh: Math.max(stock.dayHigh, newPrice),
              dayLow: Math.min(stock.dayLow, newPrice),
            },
          });

          // Broadcast via WS
          this.broadcastPriceUpdate({
            symbol: stock.symbol,
            currentPrice: newPrice,
            change: priceDiff,
            changePercent,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err: any) {
        // Silently skip simulation errors if DB is busy
      }
    }, 7000); // Every 7 seconds
  }
}
