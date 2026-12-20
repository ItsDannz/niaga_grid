import { Badge, type BadgeTone } from '@/components/ui/badge';
import type { OrderStatus } from '@/features/orders/types';

const STATUS_TONES: Record<OrderStatus, BadgeTone> = {
  PENDING: 'warning',
  PROCESSING: 'info',
  SHIPPED: 'indigo',
  DELIVERED: 'success',
  CANCELLED: 'neutral',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{status}</Badge>;
}
