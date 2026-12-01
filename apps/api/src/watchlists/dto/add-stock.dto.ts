import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class AddStockDto {
  @ApiProperty({ description: 'UUID of the stock to add to the watchlist' })
  @IsUUID('all', { message: 'A valid stock UUID must be provided' })
  @IsNotEmpty({ message: 'Stock ID is required' })
  stockId: string;
}
