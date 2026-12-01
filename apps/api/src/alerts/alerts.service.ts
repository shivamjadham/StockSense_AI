import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { AlertCondition, AlertStatus, NotificationType } from '@prisma/client';
import { MarketGateway } from '../gateway/market.gateway';

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly marketGateway?: MarketGateway,
  ) {}

  async getUserAlerts(userId: string) {
    return this.prisma.stockAlert.findMany({
      where: { userId },
      include: {
        stock: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAlert(userId: string, createDto: CreateAlertDto) {
    const stock = await this.prisma.stock.findUnique({
      where: { id: createDto.stockId },
    });
    if (!stock) {
      throw new NotFoundException('Stock not found.');
    }

    return this.prisma.stockAlert.create({
      data: {
        userId,
        stockId: stock.id,
        targetPrice: createDto.targetPrice,
        condition: createDto.condition,
        status: AlertStatus.ACTIVE,
      },
      include: {
        stock: true,
      },
    });
  }

  async toggleAlert(userId: string, alertId: string) {
    const alert = await this.prisma.stockAlert.findUnique({
      where: { id: alertId },
    });
    if (!alert) {
      throw new NotFoundException('Alert not found.');
    }
    if (alert.userId !== userId) {
      throw new ForbiddenException('Unauthorized.');
    }

    const nextStatus =
      alert.status === AlertStatus.ACTIVE ? AlertStatus.DISABLED : AlertStatus.ACTIVE;

    return this.prisma.stockAlert.update({
      where: { id: alertId },
      data: { status: nextStatus },
      include: { stock: true },
    });
  }

  async deleteAlert(userId: string, alertId: string) {
    const alert = await this.prisma.stockAlert.findUnique({
      where: { id: alertId },
    });
    if (!alert) {
      throw new NotFoundException('Alert not found.');
    }
    if (alert.userId !== userId) {
      throw new ForbiddenException('Unauthorized.');
    }

    await this.prisma.stockAlert.delete({
      where: { id: alertId },
    });

    return { message: 'Alert deleted successfully.' };
  }

  // Evaluates all active alerts and generates notifications if conditions met
  async evaluateActiveAlerts() {
    const activeAlerts = await this.prisma.stockAlert.findMany({
      where: { status: AlertStatus.ACTIVE },
      include: { stock: true },
    });

    let triggeredCount = 0;

    for (const alert of activeAlerts) {
      const currentPrice = alert.stock.currentPrice;
      let isMet = false;

      if (alert.condition === AlertCondition.ABOVE && currentPrice >= alert.targetPrice) {
        isMet = true;
      } else if (alert.condition === AlertCondition.BELOW && currentPrice <= alert.targetPrice) {
        isMet = true;
      }

      if (isMet) {
        // Mark triggered
        await this.prisma.stockAlert.update({
          where: { id: alert.id },
          data: {
            status: AlertStatus.TRIGGERED,
            triggeredAt: new Date(),
          },
        });

        // Create in-app notification
        const notification = await this.prisma.notification.create({
          data: {
            userId: alert.userId,
            title: `Price Alert Triggered: ${alert.stock.symbol}`,
            message: `${alert.stock.symbol} has crossed your target price of ₹${alert.targetPrice.toLocaleString('en-IN')} (Current price: ₹${currentPrice.toLocaleString('en-IN')}).`,
            type: NotificationType.PRICE_ALERT,
            referenceId: alert.id,
            isRead: false,
          },
        });

        // Emit real-time notification via WebSocket if client connected
        if (this.marketGateway) {
          this.marketGateway.notifyUser(alert.userId, notification);
        }

        triggeredCount++;
      }
    }

    return { checked: activeAlerts.length, triggered: triggeredCount };
  }
}
