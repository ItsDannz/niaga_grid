import type { OrderStatus } from '@/features/orders/types';

export const SELLER_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export type StatusActionVariant = 'primary' | 'danger';

export interface StatusAction {
  target: OrderStatus;
  label: string;
  variant: StatusActionVariant;
}

const ACTION_LABELS: Record<OrderStatus, { label: string; variant: StatusActionVariant } | null> = {
  PENDING: null,
  PROCESSING: { label: 'Proses Pesanan', variant: 'primary' },
  SHIPPED: { label: 'Kirim', variant: 'primary' },
  DELIVERED: { label: 'Tandai Diterima', variant: 'primary' },
  CANCELLED: { label: 'Batalkan', variant: 'danger' },
};

export function statusActions(status: OrderStatus): StatusAction[] {
  return SELLER_ALLOWED_TRANSITIONS[status].flatMap((target) => {
    const action = ACTION_LABELS[target];
    return action ? [{ target, ...action }] : [];
  });
}

export function confirmStatusMessage(target: OrderStatus): string {
  if (target === 'CANCELLED') return 'Batalkan pesanan ini? Stok akan dikembalikan.';
  return `Ubah status pesanan menjadi ${target}? Email akan dikirim ke pembeli.`;
}
