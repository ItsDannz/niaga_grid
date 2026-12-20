import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { productKeys } from '@/features/products/queries';
import { inventoryQuerySchema, updateStockSchema } from './schemas';
import type { InventoryProduct, InventoryQuery, PaginatedInventory } from './types';

export const inventoryKeys = {
  all: ['inventory'] as const,
  list: (query: InventoryQuery) => ['inventory', 'list', query] as const,
};

function withParams(path: string, entries: Array<[string, unknown]>): string {
  const params = new URLSearchParams();
  for (const [key, raw] of entries) {
    if (raw === undefined || raw === null) continue;
    if (typeof raw === 'string') {
      const value = raw.trim();
      if (value) params.set(key, value);
      continue;
    }
    params.set(key, String(raw));
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export function buildInventoryPath(query: InventoryQuery): string {
  const parsed = inventoryQuerySchema.parse(query);
  return withParams('/seller/inventory', [
    ['filter', parsed.filter],
    ['page', parsed.page],
    ['limit', parsed.limit],
  ]);
}

export function fetchInventory(query: InventoryQuery): Promise<PaginatedInventory> {
  return apiFetch<PaginatedInventory>(buildInventoryPath(query));
}

export function updateStock({ id, stock }: { id: string; stock: number }): Promise<InventoryProduct> {
  const payload = updateStockSchema.parse({ stock });
  return apiFetch<InventoryProduct>(`/seller/inventory/${encodeURIComponent(id)}/stock`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function useInventory(query: InventoryQuery) {
  return useQuery({
    queryKey: inventoryKeys.list(query),
    queryFn: () => fetchInventory(query),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateStock,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });

      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      void queryClient.invalidateQueries({ queryKey: productKeys.sellerRoot });
    },
  });
}
