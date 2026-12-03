import { IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddFundsDto {
  @ApiProperty({ example: 50000, description: 'Virtual paper-trading deposit amount in INR (₹100 to ₹1,00,00,000)' })
  @IsNumber()
  @Min(100, { message: 'Minimum virtual fund deposit is ₹100.' })
  @Max(10000000, { message: 'Maximum single virtual fund deposit is ₹1,00,00,000.' })
  amount!: number;

  @ApiPropertyOptional({ example: 'Top-up virtual paper trading capital' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  notes?: string;
}
