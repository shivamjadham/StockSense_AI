import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { StocksService } from './stocks.service';
import { StockQueryDto } from './dto/stock-query.dto';

@ApiTags('Stocks')
@Controller('stocks')
export class StocksController {
  constructor(private readonly stocksService: StocksService) {}

  @Get()
  @ApiOperation({ summary: 'List all available stocks with pagination & filtering' })
  @ApiResponse({ status: 200, description: 'Paginated stock list' })
  async getStocks(@Query() queryDto: StockQueryDto) {
    return this.stocksService.findAll(queryDto);
  }

  @Get('dashboard/market')
  @ApiOperation({
    summary: 'Get complete Indian market dashboard (Status, Indices, Breadth, Gainers, Losers, Most Active)',
  })
  @ApiResponse({ status: 200, description: 'Comprehensive market dashboard dataset' })
  async getMarketDashboard() {
    return this.stocksService.getMarketDashboard();
  }

  @Get('market-status')
  @ApiOperation({ summary: 'Get current Indian Standard Time (IST) market session status' })
  @ApiResponse({ status: 200, description: 'Current trading session status' })
  getMarketStatus() {
    return this.stocksService.getIndianMarketStatus();
  }

  @Get('overview/market')
  @ApiOperation({ summary: 'Get sample Indian benchmark market overview (NIFTY / SENSEX)' })
  @ApiResponse({ status: 200, description: 'Sample market indices data' })
  getMarketOverview() {
    return this.stocksService.getMarketOverview();
  }

  @Get('search')
  @ApiOperation({ summary: 'Search stocks by symbol or company name' })
  @ApiQuery({ name: 'q', required: true, description: 'Search keyword' })
  @ApiResponse({ status: 200, description: 'Matched stocks' })
  async searchStocks(@Query('q') q: string) {
    return this.stocksService.search(q || '');
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Get historical OHLCV candlestick series for interactive stock charts' })
  @ApiQuery({ name: 'timeframe', required: false, description: '1D, 1W, 1M' })
  @ApiQuery({ name: 'range', required: false, description: '1W, 1M, 3M, 1Y, 5Y, ALL' })
  @ApiResponse({ status: 200, description: 'Array of OHLCV candlestick data' })
  async getStockHistory(
    @Param('id') id: string,
    @Query('timeframe') timeframe = '1D',
    @Query('range') range = '1Y',
  ) {
    return this.stocksService.getHistoricalPrices(id, timeframe, range);
  }

  @Get(':id/compare/:compareId')
  @ApiOperation({ summary: 'Compare performance of two stocks over a normalized time range' })
  @ApiQuery({ name: 'range', required: false, description: '1M, 3M, 1Y' })
  @ApiResponse({ status: 200, description: 'Aligned percentage performance comparison series' })
  async compareStocks(
    @Param('id') id: string,
    @Param('compareId') compareId: string,
    @Query('range') range = '1M',
  ) {
    return this.stocksService.compareStocks(id, compareId, range);
  }

  @Get(':id/technical-analysis')
  @ApiOperation({ summary: 'Compute technical indicators (SMA, EMA, RSI, MACD, Bollinger Bands)' })
  @ApiResponse({ status: 200, description: 'Calculated technical indicator values and signals' })
  async getTechnicalAnalysis(@Param('id') id: string) {
    return this.stocksService.getTechnicalAnalysis(id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get detailed information for a specific stock by ID' })
  @ApiResponse({ status: 200, description: 'Stock details' })
  @ApiResponse({ status: 404, description: 'Stock not found' })
  async getStockById(@Param('id') id: string) {
    return this.stocksService.findById(id);
  }
}
