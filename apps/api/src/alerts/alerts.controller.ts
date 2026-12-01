import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Alerts')
@Controller('alerts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'List user target price alerts' })
  @ApiResponse({ status: 200, description: 'List of alerts' })
  async getAlerts(@CurrentUser('userId') userId: string) {
    return this.alertsService.getUserAlerts(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new stock price alert' })
  @ApiResponse({ status: 201, description: 'Alert created successfully' })
  async createAlert(
    @CurrentUser('userId') userId: string,
    @Body() createDto: CreateAlertDto,
  ) {
    return this.alertsService.createAlert(userId, createDto);
  }

  @Patch(':id/toggle')
  @ApiOperation({ summary: 'Toggle alert status between ACTIVE and DISABLED' })
  @ApiResponse({ status: 200, description: 'Alert toggled' })
  async toggleAlert(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.alertsService.toggleAlert(userId, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a price alert' })
  @ApiResponse({ status: 200, description: 'Alert deleted' })
  async deleteAlert(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.alertsService.deleteAlert(userId, id);
  }

  @Post('evaluate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger evaluation check of all active alerts' })
  @ApiResponse({ status: 200, description: 'Alert evaluation summary' })
  async evaluateAlerts() {
    return this.alertsService.evaluateActiveAlerts();
  }
}
