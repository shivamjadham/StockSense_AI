import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PortfoliosService } from './portfolios.service';
import { BuyStockDto } from './dto/buy-stock.dto';
import { SellStockDto } from './dto/sell-stock.dto';
import { AddFundsDto } from './dto/add-funds.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Portfolios')
@Controller('portfolios')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PortfoliosController {
  constructor(private readonly portfoliosService: PortfoliosService) {}

  @Get()
  @ApiOperation({ summary: 'Get or initialize virtual investment portfolio with holdings & metrics' })
  @ApiResponse({ status: 200, description: 'Virtual portfolio summary and active positions' })
  async getPortfolio(@CurrentUser('userId') userId: string) {
    return this.portfoliosService.getOrCreatePortfolio(userId);
  }

  @Post('buy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute virtual stock purchase order' })
  @ApiResponse({ status: 200, description: 'Order filled and holding updated' })
  @ApiResponse({ status: 400, description: 'Insufficient cash balance or invalid quantity' })
  async buyStock(
    @CurrentUser('userId') userId: string,
    @Body() buyDto: BuyStockDto,
  ) {
    return this.portfoliosService.buyStock(userId, buyDto.stockId, buyDto.quantity, buyDto.notes);
  }

  @Post('sell')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute virtual stock sell order' })
  @ApiResponse({ status: 200, description: 'Order filled and realized P&L recorded' })
  @ApiResponse({ status: 400, description: 'Insufficient shares in holding' })
  async sellStock(
    @CurrentUser('userId') userId: string,
    @Body() sellDto: SellStockDto,
  ) {
    return this.portfoliosService.sellStock(userId, sellDto.stockId, sellDto.quantity, sellDto.notes);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get virtual order execution ledger and transaction history' })
  @ApiResponse({ status: 200, description: 'Audit list of virtual BUY, SELL, and DEPOSIT entries' })
  async getTransactions(@CurrentUser('userId') userId: string) {
    return this.portfoliosService.getTransactions(userId);
  }

  @Post('add-funds')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add virtual paper-trading funds to portfolio cash balance (strictly virtual)' })
  @ApiResponse({ status: 200, description: 'Virtual cash balance updated and DEPOSIT logged' })
  @ApiResponse({ status: 400, description: 'Invalid deposit amount' })
  async addFunds(
    @CurrentUser('userId') userId: string,
    @Body() addFundsDto: AddFundsDto,
  ) {
    return this.portfoliosService.addVirtualFunds(userId, addFundsDto.amount, addFundsDto.notes);
  }
}
