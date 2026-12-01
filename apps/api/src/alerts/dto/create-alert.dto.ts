import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsPositive, IsUUID } from 'class-validator';
import { AlertCondition } from '@prisma/client';

export class CreateAlertDto {
  @ApiProperty({ description: 'UUID of the stock for price alert' })
  @IsUUID('all', { message: 'A valid stock UUID must be provided' })
  @IsNotEmpty({ message: 'Stock ID is required' })
  stockId: string;

  @ApiProperty({ description: 'Target threshold price in INR', example: 3000.0 })
  @IsNumber({}, { message: 'Target price must be a valid number' })
  @IsPositive({ message: 'Target price must be positive' })
  targetPrice: number;

  @ApiProperty({ enum: AlertCondition, example: AlertCondition.ABOVE })
  @IsEnum(AlertCondition, { message: 'Condition must be either ABOVE or BELOW' })
  condition: AlertCondition;
}
