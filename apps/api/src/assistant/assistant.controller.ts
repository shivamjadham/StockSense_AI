import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AssistantService } from './assistant.service';
import { AskAssistantDto } from './dto/ask-assistant.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('AI Research Assistant (RAG)')
@Controller('assistant')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('ask')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask a grounded research question about stored Indian stock data' })
  @ApiResponse({ status: 200, description: 'Grounded answer with cited sources and scope notes' })
  async askQuestion(@CurrentUser('userId') userId: string, @Body() body: AskAssistantDto) {
    return this.assistantService.askQuestion(userId, body.question, body.stockId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get authenticated user RAG research query history' })
  @ApiResponse({ status: 200, description: 'User-scoped query log history' })
  async getHistory(@CurrentUser('userId') userId: string) {
    return this.assistantService.getUserHistory(userId);
  }

  @Post('reindex')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rebuild local RAG embedding index from PostgreSQL research tables' })
  @ApiResponse({ status: 200, description: 'Document indexing count and embedding model info' })
  async reindex() {
    return this.assistantService.reindexKnowledgeBase();
  }
}
