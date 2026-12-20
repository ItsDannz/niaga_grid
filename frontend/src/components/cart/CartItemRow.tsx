import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { focusRing } from '@/components/ui/styles';
import { ProductImage } from '@/components/products/ProductImage';
import { formatRupiah } from '@/features/products/format';
import type { CartItemResponse } from '@/features/cart/types';
import { cn } from '@/lib/cn';

interface CartItemRowProps {
  item: CartItemResponse;
  busy?: boolean;
  removing?: boolean;
  error?: string;
  onUpdateQty: (itemId: string, qty: number) => void;
  onRemove: (item: CartItemResponse) => void;
}

export function CartItemRow({ item, busy = false, removing = false, error, onUpdateQty, onRemove }: CartItemRowProps) {
  const [qtyDraft, setQtyDraft] = useState(String(item.qty));
  const [localError, setLocalError] = useState<string | null>(null);
  const disabled = busy || removing;
  const stock = item.product.stock;
  const qtyId = `cart-qty-${item.id}`;
  const errorId = `cart-qty-error-${item.id}`;
  const message = localError ?? error;

  function commitDraft() {
    const parsed = Number(qtyDraft);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setLocalError('Jumlah minimal 1.');
      return;
    }
    if (parsed > stock) {
      setLocalError(`Jumlah melebihi stok tersedia (${stock}).`);
      return;
    }
    setLocalError(null);
    if (parsed !== item.qty) onUpdateQty(item.id, parsed);
  }

  function step(delta: number) {
    const next = item.qty + delta;
    if (next < 1 || next > stock) return;
    setQtyDraft(String(next));
    setLocalError(null);
    onUpdateQty(item.id, next);
  }

  return (
    <li className="p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
          <div className="size-20 shrink-0 overflow-hidden rounded-input border border-line bg-subtle">
            <ProductImage
              src={item.product.thumbnail}
              alt={item.product.name}
              sizes="80px"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Link
              href={`/products/${item.product.slug}`}
              className={cn('text-sm font-semibold text-ink underline-offset-4 hover:underline hover:decoration-brand sm:text-base', focusRing)}
            >
              {item.product.name}
            </Link>
            <p className="text-xs text-ink-muted">
              Harga satuan <span className="font-body font-medium tabular-nums text-ink-soft">{formatRupiah(item.unitPrice)}</span>
            </p>
            <p className="text-xs text-ink-muted">
              Stok tersedia <span className="font-medium tabular-nums text-ink-soft">{stock}</span>
            </p>
            {!item.product.isActive ? (
              <p className="text-xs font-medium text-danger">Produk ini sudah tidak aktif dan tidak dapat di-checkout.</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:items-end">
          <div className="flex items-center gap-2">
            <label htmlFor={qtyId} className="font-display text-xs font-medium tracking-tight text-ink-soft">
              Qty
            </label>
            <button
              type="button"
              aria-label={`Kurangi jumlah ${item.product.name}`}
              className={cn(
                'inline-flex size-9 items-center justify-center rounded-control border border-field bg-canvas text-lg leading-none text-ink-soft',
                'enabled:hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-60',
                focusRing,
              )}
              disabled={disabled || item.qty <= 1}
              onClick={() => step(-1)}
            >
              −
            </button>
            <input
              id={qtyId}
              type="number"
              inputMode="numeric"
              min={1}
              max={stock}
              step={1}
              value={qtyDraft}
              disabled={disabled}
              aria-invalid={message ? true : undefined}
              aria-describedby={message ? errorId : undefined}
              className={cn(
                'min-h-9 w-14 rounded-input border bg-canvas px-2 py-1 text-center text-sm font-medium tabular-nums text-ink',
                'disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60',
                message ? 'border-danger' : 'border-field',
                focusRing,
              )}
              onChange={(event) => setQtyDraft(event.target.value)}
              onBlur={commitDraft}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitDraft();
                }
              }}
            />
            <button
              type="button"
              aria-label={`Tambah jumlah ${item.product.name}`}
              className={cn(
                'inline-flex size-9 items-center justify-center rounded-control border border-field bg-canvas text-lg leading-none text-ink-soft',
                'enabled:hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-60',
                focusRing,
              )}
              disabled={disabled || item.qty >= stock}
              onClick={() => step(1)}
            >
              +
            </button>
          </div>

          <p className="text-sm text-ink-soft sm:text-right">
            Subtotal{' '}
            <span className="font-body font-semibold tabular-nums text-ink">{formatRupiah(item.lineTotal)}</span>
          </p>

          <Button
            variant="danger"
            loading={removing}
            loadingLabel="Menghapus..."
            disabled={busy}
            onClick={() => onRemove(item)}
          >
            Hapus
          </Button>
        </div>
      </div>

      {message ? (
        <p id={errorId} role="alert" className="mt-3 text-xs font-medium text-danger">
          {message}
        </p>
      ) : null}
    </li>
  );
}
