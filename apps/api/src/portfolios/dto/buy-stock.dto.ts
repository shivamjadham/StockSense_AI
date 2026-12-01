import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class BuyStockDto {
  @ApiProperty({ description: 'UUID of the stock to purchase' })
  @IsUUID('all', { message: 'A valid stock UUID must be provided' })
  @IsNotEmpty({ message: 'Stock ID is required' })
  stockId: string;

  @ApiProperty({ description: 'Number of shares to purchase (min: 1)', example: 10 })
  @IsInt({ message: 'Quantity must be an integer' })
  @Min(1, { message: 'Quantity must be at least 1' })
  quantity: number;

  @ApiProperty({ description: 'Optional execution notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
