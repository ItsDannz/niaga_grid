import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export type UserVoucherStatus = 'AVAILABLE' | 'USED' | 'EXPIRED';
export type VoucherScope = 'SHIPPING' | 'PRODUCT';

export interface UserVoucher {
  id: string;
  code: string;
  title: string;
  description: string | null;
  scope: VoucherScope;
  discountAmount: number;
  claimedAt: string;
  expiresAt: string;
  usedAt: string | null;
  status: UserVoucherStatus;
}

export interface DailyVoucherInfo {
  code: string;
  title: string;
  description: string | null;
  scope: VoucherScope;
  discountAmount: number;
  claimedToday: boolean;
  expiresAt: string;
}

export interface VouchersResponse {
  daily: DailyVoucherInfo | null;
  vouchers: UserVoucher[];
}

export const voucherKeys = {
  all: ['vouchers'] as const,
};

export function fetchVouchers(): Promise<VouchersResponse> {
  return apiFetch<VouchersResponse>('/vouchers');
}

export function claimDailyVoucher(): Promise<VouchersResponse> {
  return apiFetch<VouchersResponse>('/vouchers/daily-claim', { method: 'POST' });
}

export function redeemVoucher(code: string): Promise<VouchersResponse> {
  return apiFetch<VouchersResponse>('/vouchers/redeem', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function useVouchers(enabled = true) {
  return useQuery({
    queryKey: voucherKeys.all,
    queryFn: fetchVouchers,
    enabled,
  });
}

function useVoucherMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<VouchersResponse>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      queryClient.setQueryData(voucherKeys.all, data);
      void queryClient.invalidateQueries({ queryKey: voucherKeys.all });
    },
  });
}

export function useClaimDailyVoucher() {
  return useVoucherMutation<void>(() => claimDailyVoucher());
}

export function useRedeemVoucher() {
  return useVoucherMutation<string>((code) => redeemVoucher(code));
}
