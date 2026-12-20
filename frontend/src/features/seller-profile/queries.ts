import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export interface SellerProfile {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  storeAddress: string | null;
  storeDescription: string | null;
  storeCity: string | null;
  storeProvince: string | null;
}

export interface UpdateSellerProfileInput {
  storeAddress: string;
  storeDescription: string;
  storeCity: string;
  storeProvince: string;
}

export const sellerProfileKeys = {
  all: ['seller-profile'] as const,
};

export function fetchSellerProfile(): Promise<SellerProfile> {
  return apiFetch<SellerProfile>('/seller/profile');
}

export function updateSellerProfile(input: UpdateSellerProfileInput): Promise<SellerProfile> {
  return apiFetch<SellerProfile>('/seller/profile', { method: 'PATCH', body: JSON.stringify(input) });
}

export function useSellerProfile(enabled = true) {
  return useQuery({
    queryKey: sellerProfileKeys.all,
    queryFn: fetchSellerProfile,
    enabled,
  });
}

export function useUpdateSellerProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSellerProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(sellerProfileKeys.all, profile);
      void queryClient.invalidateQueries({ queryKey: sellerProfileKeys.all });
    },
  });
}

export function uploadSellerAvatar(file: File): Promise<SellerProfile> {
  const form = new FormData();
  form.append('avatar', file);
  return apiFetch<SellerProfile>('/seller/profile/avatar', { method: 'POST', body: form });
}

export function useUploadSellerAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadSellerAvatar,
    onSuccess: (profile) => {
      queryClient.setQueryData(sellerProfileKeys.all, profile);
      void queryClient.invalidateQueries({ queryKey: sellerProfileKeys.all });
    },
  });
}
