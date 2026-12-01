import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AnalyzeSentimentDto {
  @ApiProperty({ example: 'Reliance Retail expands automated delivery hubs across Western India' })
  @IsNotEmpty()
  @IsString()
  text: string;

  @ApiPropertyOptional({ example: 'RELIANCE' })
  @IsOptional()
  @IsString()
  stockSymbol?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  newsId?: string;
}
