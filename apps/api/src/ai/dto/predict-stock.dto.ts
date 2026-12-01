import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class PredictStockDto {
  @ApiPropertyOptional({ example: 'XGBoost Regressor' })
  @IsOptional()
  @IsString()
  modelName?: string;

  @ApiPropertyOptional({ example: 'ONE_DAY' })
  @IsOptional()
  @IsString()
  horizon?: string;
}
