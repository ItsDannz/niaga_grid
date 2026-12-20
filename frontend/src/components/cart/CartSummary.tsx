import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatRupiah } from '@/features/products/format';
import type { CartResponse } from '@/features/cart/types';
import { cn } from '@/lib/cn';

export function CartSummary({ cart }: { cart: CartResponse }) {
  const empty = cart.items.length === 0;

  return (
    <Card className="space-y-4 lg:sticky lg:top-24">
      <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Ringkasan</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-soft">Total ({cart.totalItems} item)</dt>
          <dd className="font-body text-base font-semibold tabular-nums text-ink">{formatRupiah(cart.total)}</dd>
        </div>
      </dl>
      <p className="text-xs text-ink-muted">Total dihitung oleh server berdasarkan harga dan jumlah terbaru.</p>

      {empty ? (
        <div className="space-y-2">
          <span
            aria-disabled="true"
            className={cn(buttonClasses('primary', 'w-full'), 'cursor-not-allowed opacity-60')}
          >
            Checkout
          </span>
          <Link href="/catalog" className={buttonClasses('secondary', 'w-full')}>
            Jelajahi Katalog
          </Link>
        </div>
      ) : (
        <Link href="/checkout" className={buttonClasses('primary', 'w-full')}>
          Checkout
        </Link>
      )}
    </Card>
  );
}
