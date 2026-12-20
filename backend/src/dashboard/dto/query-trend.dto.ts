import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { TREND_RANGES, TrendRange } from '../period.js';

export class QueryTrendDto {
  @ApiProperty({ enum: TREND_RANGES })
  @IsIn(TREND_RANGES)
  range!: TrendRange;
}
