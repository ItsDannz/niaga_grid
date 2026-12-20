import { Category } from '../generated/prisma/client.js';

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export function toCategoryDto(category: Category): CategoryDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    createdAt: category.createdAt.toISOString(),
  };
}
