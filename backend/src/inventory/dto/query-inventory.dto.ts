import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export const INVENTORY_FILTERS = ['all', 'low', 'out'] as const;
export type InventoryFilter = (typeof INVENTORY_FILTERS)[number];

export class QueryInventoryDto {
  @IsOptional()
  @IsIn(INVENTORY_FILTERS)
  filter: InventoryFilter = 'all';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}
