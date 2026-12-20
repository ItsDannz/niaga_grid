import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProductSummary } from '@/features/products/types';
import { apiFetch } from '@/lib/api';

export interface WishlistResponse {
  data: ProductSummary[];
}

export const wishlistKeys = {
  all: ['wishlist'] as const,
};

export function fetchWishlist(): Promise<WishlistResponse> {
  return apiFetch<WishlistResponse>('/wishlist');
}

export function addWishlistItem(productId: string): Promise<WishlistResponse> {
  return apiFetch<WishlistResponse>(`/wishlist/${encodeURIComponent(productId)}`, { method: 'POST' });
}

export function removeWishlistItem(productId: string): Promise<WishlistResponse> {
  return apiFetch<WishlistResponse>(`/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE' });
}

export function useWishlist(enabled = true) {
  return useQuery({
    queryKey: wishlistKeys.all,
    queryFn: fetchWishlist,
    enabled,
  });
}

function useWishlistMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<WishlistResponse>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (wishlist) => {
      queryClient.setQueryData(wishlistKeys.all, wishlist);
      void queryClient.invalidateQueries({ queryKey: wishlistKeys.all });
    },
  });
}

export function useAddWishlistItem() {
  return useWishlistMutation(addWishlistItem);
}

export function useRemoveWishlistItem() {
  return useWishlistMutation(removeWishlistItem);
}
