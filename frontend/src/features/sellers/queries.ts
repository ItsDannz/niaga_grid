import { useQuery } from '@tanstack/react-query';
import type { PaginatedProducts } from '@/features/products/types';
import { apiFetch } from '@/lib/api';

export interface PublicSellerProfile {
  id: string;
  name: string;
  avatar: string | null;
  storeDescription: string | null;
  storeAddress: string | null;
  storeCity: string | null;
  storeProvince: string | null;
  joinedAt: string;
  productCount: number;
  soldCount: number;
  rating: {
    average: number;
    count: number;
  };
}

export const sellerKeys = {
  all: ['sellers'] as const,
  detail: (id: string) => ['sellers', 'detail', id] as const,
  products: (id: string) => ['sellers', 'products', id] as const,
};

export function fetchSeller(id: string): Promise<PublicSellerProfile> {
  return apiFetch<PublicSellerProfile>(`/sellers/${encodeURIComponent(id)}`);
}

export function fetchSellerProducts(id: string): Promise<PaginatedProducts> {
  const params = new URLSearchParams({ sellerId: id, sort: 'newest', page: '1', limit: '24' });
  return apiFetch<PaginatedProducts>(`/products?${params.toString()}`);
}

export function useSeller(id: string | undefined) {
  return useQuery({
    queryKey: sellerKeys.detail(id ?? ''),
    queryFn: () => fetchSeller(id as string),
    enabled: Boolean(id),
  });
}

export function useSellerProducts(id: string | undefined) {
  return useQuery({
    queryKey: sellerKeys.products(id ?? ''),
    queryFn: () => fetchSellerProducts(id as string),
    enabled: Boolean(id),
  });
}
