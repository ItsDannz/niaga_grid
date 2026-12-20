import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { cartKeys } from '@/features/cart/queries';
import type { CreateOrderOutput } from './schemas';
import type { OrderDetail, OrdersQuery, PaginatedOrders } from './types';

export const orderKeys = {
  all: ['orders'] as const,
  list: (query: OrdersQuery) => ['orders', 'list', query] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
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

export function buildOrdersPath(query: OrdersQuery): string {
  return withParams('/orders', [
    ['status', query.status],
    ['startDate', query.startDate],
    ['endDate', query.endDate],
    ['page', query.page ?? 1],
    ['limit', query.limit ?? 10],
  ]);
}

export function fetchOrders(query: OrdersQuery): Promise<PaginatedOrders> {
  return apiFetch<PaginatedOrders>(buildOrdersPath(query));
}

export function fetchOrder(id: string): Promise<OrderDetail> {
  return apiFetch<OrderDetail>(`/orders/${encodeURIComponent(id)}`);
}

export function createOrder(input: CreateOrderOutput): Promise<OrderDetail> {
  return apiFetch<OrderDetail>('/orders', { method: 'POST', body: JSON.stringify(input) });
}

export function cancelOrder(id: string): Promise<OrderDetail> {
  return apiFetch<OrderDetail>(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' });
}

export function payOrder(id: string): Promise<OrderDetail> {
  return apiFetch<OrderDetail>(`/orders/${encodeURIComponent(id)}/pay`, { method: 'PATCH' });
}

export function useOrders(query: OrdersQuery, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: orderKeys.list(query),
    queryFn: () => fetchOrders(query),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: orderKeys.detail(id ?? ''),
    queryFn: () => fetchOrder(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOrder,
    onSuccess: () => {

      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

export function useCancelOrder(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelOrder(id),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

export function usePayOrder(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => payOrder(id),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}
