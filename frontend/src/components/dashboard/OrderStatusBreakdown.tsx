import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ORDER_STATUSES, type OrderStatus } from '@/features/orders/types';
import { percentageLabel } from '@/features/dashboard/format';
import type { OrderStatusCount } from '@/features/dashboard/types';

const BAR_TONES: Record<OrderStatus, string> = {
  PENDING: 'bg-warning',
  PROCESSING: 'bg-customer',
  SHIPPED: 'bg-status-indigo',
  DELIVERED: 'bg-success',
  CANCELLED: 'bg-status-neutral',
};

interface OrderStatusBreakdownProps {
  breakdown: OrderStatusCount[];
  loading?: boolean;
}

export function OrderStatusBreakdown({ breakdown, loading = false }: OrderStatusBreakdownProps) {
  const counts = new Map(breakdown.map((entry) => [entry.status, entry.count]));
  const rows = ORDER_STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }));
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <section aria-labelledby="status-pesanan" className="h-full">
      <Card className="flex h-full flex-col gap-4">
        <div>
          <h2 id="status-pesanan" className="font-display text-xl font-semibold tracking-tight text-ink">
            Status Pesanan
          </h2>
          <p className="mt-1 text-xs text-ink-muted">Seluruh pesanan yang memuat produk Anda.</p>
        </div>

        {loading ? (
          <div role="status" aria-busy="true" className="space-y-3">
            <span className="sr-only">Memuat status pesanan...</span>
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-5 w-full rounded-badge" />
            ))}
          </div>
        ) : total === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-subtle px-4 py-6 text-center text-sm text-ink-soft">
            Belum ada pesanan.
          </p>
        ) : (
          <ul className="space-y-3">
            {rows.map((row) => (
              <li key={row.status}>
                <div className="flex items-center justify-between gap-2">
                  <OrderStatusBadge status={row.status} />
                  <span className="text-xs tabular-nums text-ink-soft">
                    {row.count} <span className="text-ink-muted">({percentageLabel(row.count, total)})</span>
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
                  <div
                    className={`h-full rounded-full ${BAR_TONES[row.status]}`}
                    style={{ width: percentageLabel(row.count, total) }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
