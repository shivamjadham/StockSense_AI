import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { NewsService } from './news.service';

@ApiTags('News')
@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  @ApiOperation({ summary: 'List financial news articles with category & symbol filtering' })
  @ApiQuery({ name: 'category', required: false, description: 'MARKET, ECONOMY, EARNINGS, TECHNOLOGY' })
  @ApiQuery({ name: 'query', required: false, description: 'Keyword search' })
  @ApiQuery({ name: 'symbol', required: false, description: 'Filter by related stock symbol (e.g. RELIANCE)' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({ status: 200, description: 'Paginated news list' })
  async getNews(
    @Query('category') category?: string,
    @Query('query') query?: string,
    @Query('symbol') symbol?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.newsService.findAll(category, query, symbol, Number(page), Number(limit));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details for a specific news item' })
  @ApiResponse({ status: 200, description: 'News metadata and external link' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  async getNewsById(@Param('id') id: string) {
    return this.newsService.findById(id);
  }
}
