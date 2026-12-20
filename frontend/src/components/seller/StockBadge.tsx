import { Badge } from '@/components/ui/badge';
import { stockStatusLabel, stockStatusTone } from '@/features/inventory/format';
import type { InventoryProduct } from '@/features/inventory/types';

export function StockBadge({ product }: { product: Pick<InventoryProduct, 'lowStock' | 'outOfStock'> }) {
  return <Badge tone={stockStatusTone(product)}>{stockStatusLabel(product)}</Badge>;
}
