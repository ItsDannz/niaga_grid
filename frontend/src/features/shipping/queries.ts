import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export interface ShippingGroup {
  sellerId: string;
  sellerName: string;
  storeCity: string | null;
  storeProvince: string | null;
  itemCount: number;
  subtotal: number;
  shippingCost: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
}

export interface ShippingQuote {
  subtotal: number;
  shippingCost: number;
  total: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  groups: ShippingGroup[];
}

export function fetchShippingEstimate(shippingCity: string): Promise<ShippingQuote> {
  return apiFetch<ShippingQuote>('/shipping/estimate', {
    method: 'POST',
    body: JSON.stringify({ shippingCity }),
  });
}

export function useShippingEstimate(shippingCity: string) {
  const city = shippingCity.trim();
  return useQuery({
    queryKey: ['shipping-estimate', city],
    queryFn: () => fetchShippingEstimate(city),
    enabled: city.length >= 3,
    retry: false,
  });
}
