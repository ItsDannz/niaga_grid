import Link from 'next/link';
import { focusRing } from '@/components/ui/styles';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { formatOrderDate } from '@/features/orders/format';
import type { SellerOrderSummary } from '@/features/seller-orders/types';
import { formatRupiah } from '@/features/products/format';
import { cn } from '@/lib/cn';

export function SellerOrderRow({ order }: { order: SellerOrderSummary }) {
  return (
    <li>
      <Link
        href={`/seller/orders/${order.id}`}
        className={cn(
          'grid grid-cols-2 gap-x-4 gap-y-1 rounded-input border border-transparent p-3',
          'sm:grid-cols-[minmax(0,1.7fr)_7rem_5rem_8rem_auto] sm:items-center sm:gap-4 sm:p-4',
          'motion-safe:transition-colors hover:border-brand hover:bg-subtle/60',
          focusRing,
        )}
      >
        <span className="min-w-0 truncate font-mono text-sm font-semibold tabular-nums text-ink">
          {order.orderNumber}
        </span>
        <span className="justify-self-end sm:order-2 sm:justify-self-start">
          <OrderStatusBadge status={order.status} />
        </span>
        <span className="justify-self-end text-xs tabular-nums text-ink-soft sm:order-3 sm:justify-self-start sm:text-sm">
          {order.totalItems} item
        </span>
        <span className="justify-self-end font-body text-sm font-semibold tabular-nums text-ink sm:order-4 sm:justify-self-start">
          {formatRupiah(order.totalAmount)}
        </span>
        <span className="justify-self-end text-xs text-ink-muted sm:order-5">
          {formatOrderDate(order.createdAt)}
        </span>
      </Link>
    </li>
  );
}
