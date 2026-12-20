import type { BadgeTone } from '@/components/ui/badge';
import type { InventoryProduct } from './types';

export function stockStatusLabel(product: Pick<InventoryProduct, 'lowStock' | 'outOfStock'>): string {
  if (product.outOfStock) return 'Stok habis';
  if (product.lowStock) return 'Stok menipis';
  return 'Aman';
}

export function stockStatusTone(product: Pick<InventoryProduct, 'lowStock' | 'outOfStock'>): BadgeTone {
  if (product.outOfStock) return 'danger';
  if (product.lowStock) return 'warning';
  return 'success';
}
