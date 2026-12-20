import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { OrderStatus } from '@/features/orders/types';
import { sellerOrdersQuerySchema, updateOrderStatusSchema } from './schemas';
import type { PaginatedSellerOrders, SellerOrderDetail, SellerOrdersQuery } from './types';

export const sellerOrderKeys = {
  all: ['seller-orders'] as const,
  list: (query: SellerOrdersQuery) => ['seller-orders', 'list', query] as const,
  detail: (id: string) => ['seller-orders', 'detail', id] as const,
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

export function buildSellerOrdersPath(query: SellerOrdersQuery): string {
  const parsed = sellerOrdersQuerySchema.parse(query);
  return withParams('/seller/orders', [
    ['status', parsed.status],
    ['page', parsed.page],
    ['limit', parsed.limit],
  ]);
}

export function fetchSellerOrders(query: SellerOrdersQuery): Promise<PaginatedSellerOrders> {
  return apiFetch<PaginatedSellerOrders>(buildSellerOrdersPath(query));
}

export function fetchSellerOrder(id: string): Promise<SellerOrderDetail> {
  return apiFetch<SellerOrderDetail>(`/seller/orders/${encodeURIComponent(id)}`);
}

export function updateSellerOrderStatus({
  id,
  status,
}: {
  id: string;
  status: OrderStatus;
}): Promise<SellerOrderDetail> {
  const payload = updateOrderStatusSchema.parse({ status });
  return apiFetch<SellerOrderDetail>(`/seller/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function useSellerOrders(query: SellerOrdersQuery) {
  return useQuery({
    queryKey: sellerOrderKeys.list(query),
    queryFn: () => fetchSellerOrders(query),
    placeholderData: keepPreviousData,
  });
}

export function useSellerOrder(id: string | undefined) {
  return useQuery({
    queryKey: sellerOrderKeys.detail(id ?? ''),
    queryFn: () => fetchSellerOrder(id as string),
    enabled: Boolean(id),
  });
}

export function useUpdateOrderStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: OrderStatus) => updateSellerOrderStatus({ id, status }),
    onSuccess: (detail) => {
      queryClient.setQueryData(sellerOrderKeys.detail(id), detail);
      void queryClient.invalidateQueries({ queryKey: sellerOrderKeys.all });
    },

    onError: () => {
      void queryClient.invalidateQueries({ queryKey: sellerOrderKeys.all });
    },
  });
}
