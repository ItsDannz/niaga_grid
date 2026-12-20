
import type { PaginationMeta } from '@/features/products/types';

export const INVENTORY_FILTERS = ['all', 'low', 'out'] as const;
export type InventoryFilter = (typeof INVENTORY_FILTERS)[number];

export interface InventoryProduct {
  id: string;
  name: string;
  sku: string;
  stock: number;
  isActive: boolean;
  soldCount: number;
  lowStock: boolean;
  outOfStock: boolean;
  thumbnail: string | null;
  updatedAt: string;
}

export interface PaginatedInventory {
  data: InventoryProduct[];
  meta: PaginationMeta;
}

export interface InventoryQuery {
  filter?: InventoryFilter;
  page?: number;
  limit?: number;
}
