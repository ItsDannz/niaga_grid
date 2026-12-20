import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateSellerProfileDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  storeAddress?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  storeDescription?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  storeCity?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  storeProvince?: string;
}
