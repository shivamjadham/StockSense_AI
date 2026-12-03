import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AskAssistantDto {
  @ApiProperty({ example: 'Why is RELIANCE classified as Bullish and what are its major risks?' })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  question!: string;

  @ApiPropertyOptional({ description: 'Optional specific stock UUID to focus context retrieval' })
  @IsOptional()
  @IsString()
  stockId?: string;
}
