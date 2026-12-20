import { formatRupiah } from '@/features/products/format';
import type { SellerOrderItemResponse } from '@/features/seller-orders/types';

export function SellerOrderItemList({ items }: { items: SellerOrderItemResponse[] }) {
  if (items.length === 0) {
    return <p className="py-4 text-sm text-ink-muted">Tidak ada item milik Anda pada pesanan ini.</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li
          key={item.id}
          className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4"
        >
          <p className="min-w-0 text-sm font-medium text-ink">{item.productNameSnapshot}</p>
          <p className="text-xs text-ink-soft sm:text-sm">
            <span className="tabular-nums">{item.qty}</span> ×{' '}
            <span className="font-body tabular-nums">{formatRupiah(item.unitPriceSnapshot)}</span>
          </p>
          <p className="font-body text-sm font-semibold tabular-nums text-ink sm:text-right">
            {formatRupiah(item.lineTotal)}
          </p>
        </li>
      ))}
    </ul>
  );
}
