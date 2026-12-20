import { Transform } from 'class-transformer';
import { IsInt, IsUUID, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class AddCartItemDto {
  @Transform(trim)
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  qty!: number;
}
