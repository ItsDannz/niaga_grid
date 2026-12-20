import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { AddCartItemOutput } from './schemas';
import type { CartResponse } from './types';

export const cartKeys = {
  all: ['cart'] as const,
};

export function fetchCart(): Promise<CartResponse> {
  return apiFetch<CartResponse>('/cart');
}

export function addCartItem(input: AddCartItemOutput): Promise<CartResponse> {
  return apiFetch<CartResponse>('/cart/items', { method: 'POST', body: JSON.stringify(input) });
}

export function updateCartItem({ itemId, qty }: { itemId: string; qty: number }): Promise<CartResponse> {
  return apiFetch<CartResponse>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ qty }),
  });
}

export function removeCartItem(itemId: string): Promise<CartResponse> {
  return apiFetch<CartResponse>(`/cart/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
}

export function useCart(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: cartKeys.all,
    queryFn: fetchCart,
    enabled: options.enabled ?? true,
  });
}

function useCartMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<CartResponse>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKeys.all, cart);
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useAddCartItem() {
  return useCartMutation(addCartItem);
}

export function useUpdateCartItem() {
  return useCartMutation(updateCartItem);
}

export function useRemoveCartItem() {
  return useCartMutation((itemId: string) => removeCartItem(itemId));
}
