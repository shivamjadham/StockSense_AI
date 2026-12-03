import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RiskService } from './risk.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Risk Management')
@Controller('risk')
export class RiskController {
  constructor(private readonly riskService: RiskService) {}

  @Get('stock/:stockId')
  @ApiOperation({ summary: 'Analyze historical volatility, drawdown, Sharpe, Beta, and VaR for a stock' })
  @ApiResponse({ status: 200, description: 'Quantitative stock risk breakdown with documented assumptions' })
  async getStockRisk(@Param('stockId') stockId: string, @Query('days') days?: string) {
    const parsedDays = days ? Math.min(365, Math.max(5, parseInt(days, 10) || 90)) : 90;
    return this.riskService.getStockRisk(stockId, parsedDays);
  }

  @Get('portfolio')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Analyze virtual portfolio concentration, diversification, volatility, and VaR' })
  @ApiResponse({ status: 200, description: 'Portfolio allocation & position-sizing risk report' })
  async getPortfolioRisk(@CurrentUser('userId') userId: string, @Query('days') days?: string) {
    const parsedDays = days ? Math.min(365, Math.max(5, parseInt(days, 10) || 90)) : 90;
    return this.riskService.getPortfolioRisk(userId, parsedDays);
  }
}
