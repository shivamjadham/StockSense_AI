import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { PredictStockDto } from './dto/predict-stock.dto';
import { AnalyzeSentimentDto } from './dto/analyze-sentiment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('AI & Machine Learning')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('status')
  @ApiOperation({ summary: 'Check Python FastAPI AI microservice connectivity' })
  @ApiResponse({ status: 200, description: 'AI service health and memory diagnostics' })
  async getAiServiceStatus() {
    return this.aiService.getAiServiceStatus();
  }

  @Get('models')
  @ApiOperation({ summary: 'List registered ML models and historical evaluation metrics' })
  @ApiResponse({ status: 200, description: 'Active models, algorithms, MAE, and R2 scores' })
  async getRegisteredModels() {
    return this.aiService.getRegisteredModels();
  }

  @Get('predictions/:stockId')
  @ApiOperation({ summary: 'Get next-day price prediction using trained ML models' })
  @ApiResponse({ status: 200, description: 'Predicted price, percentage return, and confidence bounds' })
  async getStockPrediction(
    @Param('stockId') stockId: string,
    @Query('model') modelName?: string,
  ) {
    return this.aiService.predictStock(stockId, modelName || 'XGBoost Regressor');
  }

  @Post('predictions/:stockId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate forward price prediction for stock' })
  @ApiResponse({ status: 200, description: 'Generated prediction result' })
  async predictStock(
    @Param('stockId') stockId: string,
    @Body() body: PredictStockDto,
  ) {
    return this.aiService.predictStock(stockId, body.modelName || 'XGBoost Regressor');
  }

  @Post('predict')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate forward price prediction for stock (alias)' })
  async predictStockAlias(@Body() body: any) {
    const stockId = body.stock_id || body.stockId;
    return this.aiService.predictStock(stockId, body.model_name || body.modelName || 'XGBoost Regressor');
  }

  @Get('recommendations/:stockId')
  @ApiOperation({ summary: 'Get multi-factor AI research recommendation (BULLISH/BEARISH/NEUTRAL)' })
  @ApiResponse({ status: 200, description: 'Classification, composite score, and synthesis' })
  async getRecommendation(@Param('stockId') stockId: string) {
    return this.aiService.getRecommendation(stockId);
  }

  @Get('recommend/:stockId')
  @ApiOperation({ summary: 'Get multi-factor AI research recommendation (alias)' })
  async getRecommendationAlias(@Param('stockId') stockId: string) {
    return this.aiService.getRecommendation(stockId);
  }

  @Get('explain/:stockId')
  @ApiOperation({ summary: 'Get SHAP (TreeExplainer) feature attributions for prediction' })
  @ApiResponse({ status: 200, description: 'Base value, SHAP values, and ranked contributors' })
  async getShapExplanation(
    @Param('stockId') stockId: string,
    @Query('model') model?: string,
  ) {
    return this.aiService.getShapExplanation(stockId, model || 'XGBoost Regressor');
  }

  @Get('sentiment/news')
  @ApiOperation({ summary: 'List analyzed financial news items with FinBERT sentiment scores' })
  @ApiResponse({ status: 200, description: 'News list with positive, negative, and compound scores' })
  async getNewsSentiments(@Query('limit') limit?: string) {
    return this.aiService.getNewsSentiments(limit ? parseInt(limit, 10) : 20);
  }

  @Post('sentiment/analyze')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analyze custom financial headline or text using FinBERT' })
  @ApiResponse({ status: 200, description: 'Sentiment classification and probability scores' })
  async analyzeCustomHeadline(@Body() body: AnalyzeSentimentDto) {
    return this.aiService.analyzeCustomHeadline(body.text, body.stockSymbol);
  }

  @Post('train')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger model training across all Indian stocks' })
  @ApiResponse({ status: 200, description: 'Training status, model evaluation metrics' })
  async triggerTraining() {
    return this.aiService.triggerTraining();
  }

  @Get('experiments')
  @ApiOperation({ summary: 'List MLflow experiment tracking runs and metrics comparison' })
  @ApiResponse({ status: 200, description: 'MLflow runs, hyperparameters, and metrics' })
  async getExperiments() {
    return this.aiService.getExperiments();
  }

  @Post('models/:modelId/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an ML model version as active production model (Admin only)' })
  async activateModel(@Param('modelId') modelId: string) {
    return this.aiService.activateModel(modelId);
  }

  @Get('drift')
  @ApiOperation({ summary: 'Get model data drift & performance monitoring history' })
  @ApiResponse({ status: 200, description: 'PSI/KS feature drift & RMSE degradation history' })
  async getDriftReports(@Query('limit') limit?: string) {
    return this.aiService.getDriftReports(limit ? parseInt(limit, 10) : 20);
  }

  @Post('drift/check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger live feature drift and performance check' })
  async triggerDriftCheck(@Query('model') model?: string, @Query('stockId') stockId?: string) {
    return this.aiService.triggerDriftCheck(model || 'XGBoost Regressor', stockId);
  }
}
