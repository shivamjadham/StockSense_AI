import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateWatchlistDto {
  @ApiProperty({ example: 'My Bluechips', description: 'Name of the watchlist' })
  @IsString()
  @IsNotEmpty({ message: 'Watchlist name is required' })
  @MaxLength(50, { message: 'Watchlist name must not exceed 50 characters' })
  name: string;
}
