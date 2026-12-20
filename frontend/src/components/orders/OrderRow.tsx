import Link from 'next/link';
import { focusRing } from '@/components/ui/styles';
import { formatOrderDate } from '@/features/orders/format';
import type { OrderSummary } from '@/features/orders/types';
import { formatRupiah } from '@/features/products/format';
import { cn } from '@/lib/cn';
import { OrderStatusBadge } from './OrderStatusBadge';

export function OrderRow({ order }: { order: OrderSummary }) {
  return (
    <li>
      <Link
        href={`/orders/${order.id}`}
        className={cn(
          'grid grid-cols-2 gap-x-4 gap-y-1 rounded-input border border-transparent p-3 sm:grid-cols-[minmax(0,1.6fr)_8rem_7rem_auto_auto] sm:items-center sm:gap-4 sm:p-4',
          'motion-safe:transition-colors hover:border-brand hover:bg-subtle/60',
          focusRing,
        )}
      >
        <span className="min-w-0 truncate font-mono text-sm font-semibold tabular-nums text-ink">
          {order.orderNumber}
        </span>
        <span className="justify-self-end text-xs text-ink-muted sm:order-4 sm:justify-self-start">
          {formatOrderDate(order.createdAt)}
        </span>
        <span className="sm:order-2">
          <OrderStatusBadge status={order.status} />
        </span>
        <span className="justify-self-end text-xs tabular-nums text-ink-soft sm:order-3 sm:justify-self-start sm:text-sm">
          {order.totalItems} item
        </span>
        <span className="justify-self-end font-body text-sm font-semibold tabular-nums text-ink sm:order-5">
          {formatRupiah(order.total)}
        </span>
      </Link>
    </li>
  );
}
