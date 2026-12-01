import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { QueueService } from './queue.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Background Jobs')
@Controller('queue')
export class QueueController {
  constructor(private readonly queueService: QueueService) {}

  @Get('status')
  @ApiOperation({ summary: 'Get Redis & BullMQ background job queue status' })
  @ApiResponse({ status: 200, description: 'Queue connectivity and active job counts' })
  async getStatus() {
    return this.queueService.getQueueStatus();
  }

  @Post('trigger-alert-check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enqueue immediate background price alert evaluation job' })
  @ApiResponse({ status: 200, description: 'Job enqueued' })
  async triggerAlertCheck() {
    await this.queueService.dispatchAlertCheckJob();
    return { message: 'Alert evaluation background job dispatched to BullMQ.' };
  }
}
