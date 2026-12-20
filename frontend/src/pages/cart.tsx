import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { CartItemRow } from '@/components/cart/CartItemRow';
import { CartSummary } from '@/components/cart/CartSummary';
import { AppLayout } from '@/components/layout/AppLayout';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingPanel } from '@/components/ui/skeleton';
import { CART_EMPTY_MESSAGE, cartErrorMessage } from '@/features/cart/messages';
import { useCart, useRemoveCartItem, useUpdateCartItem } from '@/features/cart/queries';
import type { CartItemResponse } from '@/features/cart/types';
import { ApiError } from '@/lib/api';

type RowAction = { id: string; action: 'update' | 'remove' };

function CartView() {
  const cartQuery = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const [rowAction, setRowAction] = useState<RowAction | null>(null);
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});

  const notFound = cartQuery.error instanceof ApiError && cartQuery.error.statusCode === 404;

  function setItemError(itemId: string, message: string | null) {
    setItemErrors((current) => {
      const next = { ...current };
      if (message) next[itemId] = message;
      else delete next[itemId];
      return next;
    });
  }

  async function handleUpdateQty(itemId: string, qty: number) {
    setRowAction({ id: itemId, action: 'update' });
    setItemError(itemId, null);
    try {
      await updateItem.mutateAsync({ itemId, qty });
      toast.success('Jumlah item diperbarui.');
    } catch (error) {
      const message = cartErrorMessage(error, 'Jumlah item gagal diperbarui.');
      setItemError(itemId, message);
      toast.error(message);
    } finally {
      setRowAction(null);
    }
  }

  async function handleRemove(item: CartItemResponse) {
    if (!window.confirm(`Hapus ${item.product.name} dari keranjang?`)) return;
    setRowAction({ id: item.id, action: 'remove' });
    setItemError(item.id, null);
    try {
      await removeItem.mutateAsync(item.id);
      toast.success('Item dihapus dari keranjang.');
    } catch (error) {
      const message = cartErrorMessage(error, 'Item gagal dihapus.');
      setItemError(item.id, message);
      toast.error(message);
    } finally {
      setRowAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Keranjang</h1>
        <p className="mt-2 text-sm text-ink-soft sm:text-base">
          Periksa jumlah item, lalu lanjutkan ke checkout bila sudah sesuai.
        </p>
      </div>

      {cartQuery.isPending ? <LoadingPanel label="Memuat keranjang Anda..." /> : null}

      {cartQuery.isError ? (
        <Alert
          title={notFound ? 'Keranjang tidak ditemukan.' : 'Keranjang tidak dapat dimuat'}
          action={
            <Button variant="secondary" onClick={() => void cartQuery.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          {notFound
            ? 'Muat ulang halaman untuk membuat keranjang baru.'
            : cartErrorMessage(cartQuery.error, 'Periksa koneksi internet Anda, lalu coba lagi.')}
        </Alert>
      ) : null}

      {cartQuery.data && cartQuery.data.items.length === 0 ? (
        <Card className="space-y-4 text-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="mx-auto size-12 text-ink-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h6.7a2 2 0 0 0 2-1.6L20 7H6" />
            <circle cx="9.5" cy="19" r="1.2" />
            <circle cx="17" cy="19" r="1.2" />
          </svg>
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Keranjang masih kosong</h2>
          <p className="mx-auto max-w-md text-sm text-ink-soft">{CART_EMPTY_MESSAGE}</p>
          <Link href="/catalog" className={buttonClasses('primary', 'w-full sm:w-auto')}>
            Jelajahi Katalog
          </Link>
        </Card>
      ) : null}

      {cartQuery.data && cartQuery.data.items.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <Card className="p-0">
            <h2 className="sr-only">Item keranjang</h2>
            <ul className="divide-y divide-line">
              {cartQuery.data.items.map((item) => (
                <CartItemRow
                  key={`${item.id}-${item.qty}`}
                  item={item}
                  busy={rowAction?.id === item.id && rowAction.action === 'update'}
                  removing={rowAction?.id === item.id && rowAction.action === 'remove'}
                  error={itemErrors[item.id]}
                  onUpdateQty={(itemId, qty) => void handleUpdateQty(itemId, qty)}
                  onRemove={(target) => void handleRemove(target)}
                />
              ))}
            </ul>
          </Card>

          <CartSummary cart={cartQuery.data} />
        </div>
      ) : null}
    </div>
  );
}

export default function CartPage() {
  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Keranjang | NiagaGrid</title>
        <meta name="description" content="Periksa item di keranjang NiagaGrid sebelum checkout." />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <CartView />
      </ProtectedRoute>
    </AppLayout>
  );
}
