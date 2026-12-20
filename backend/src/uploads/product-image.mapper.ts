import { ProductImage } from '../generated/prisma/client.js';

export interface ProductImageDto {
  id: string;
  productId: string;
  path: string;
  alt: string;
  order: number;
}

export function toProductImageDto(image: ProductImage): ProductImageDto {
  return {
    id: image.id,
    productId: image.productId,
    path: image.path,
    alt: image.alt,
    order: image.order,
  };
}
