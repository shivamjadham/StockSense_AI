import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { WatchlistsService } from './watchlists.service';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';
import { AddStockDto } from './dto/add-stock.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Watchlists')
@Controller('watchlists')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WatchlistsController {
  constructor(private readonly watchlistsService: WatchlistsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all watchlists for authenticated user' })
  @ApiResponse({ status: 200, description: 'List of user watchlists' })
  async getWatchlists(@CurrentUser('userId') userId: string) {
    return this.watchlistsService.findAllForUser(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new watchlist' })
  @ApiResponse({ status: 201, description: 'Watchlist created' })
  async createWatchlist(
    @CurrentUser('userId') userId: string,
    @Body() createWatchlistDto: CreateWatchlistDto,
  ) {
    return this.watchlistsService.create(userId, createWatchlistDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific watchlist by ID' })
  @ApiResponse({ status: 200, description: 'Watchlist details' })
  @ApiResponse({ status: 403, description: 'Forbidden (not owner)' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async getWatchlist(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.watchlistsService.findOneForUser(id, userId);
  }

  @Post(':id/stocks')
  @ApiOperation({ summary: 'Add a stock to a watchlist' })
  @ApiResponse({ status: 201, description: 'Stock added to watchlist' })
  @ApiResponse({ status: 409, description: 'Duplicate stock in watchlist' })
  async addStockToWatchlist(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() addStockDto: AddStockDto,
  ) {
    return this.watchlistsService.addStock(id, userId, addStockDto);
  }

  @Delete(':id/stocks/:stockId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a stock from a watchlist' })
  @ApiResponse({ status: 200, description: 'Stock removed' })
  @ApiResponse({ status: 404, description: 'Stock not in watchlist' })
  async removeStockFromWatchlist(
    @Param('id') id: string,
    @Param('stockId') stockId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.watchlistsService.removeStock(id, stockId, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a watchlist' })
  @ApiResponse({ status: 200, description: 'Watchlist deleted' })
  @ApiResponse({ status: 403, description: 'Forbidden (not owner)' })
  async deleteWatchlist(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.watchlistsService.delete(id, userId);
  }
}
