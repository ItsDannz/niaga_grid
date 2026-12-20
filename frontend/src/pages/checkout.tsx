import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { CheckoutForm } from '@/components/orders/CheckoutForm';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingPanel } from '@/components/ui/skeleton';
import { cartErrorMessage } from '@/features/cart/messages';
import { useCart } from '@/features/cart/queries';
import { orderErrorMessage } from '@/features/orders/messages';
import { useCreateOrder } from '@/features/orders/queries';
import type { CreateOrderOutput } from '@/features/orders/schemas';
import { formatRupiah } from '@/features/products/format';
import { useAuth } from '@/lib/auth';

function CheckoutView() {
  const router = useRouter();
  const { user } = useAuth();
  const cartQuery = useCart();
  const createOrder = useCreateOrder();
  const [serverError, setServerError] = useState<string | null>(null);

  async function handleSubmit(values: CreateOrderOutput) {
    setServerError(null);
    try {
      const order = await createOrder.mutateAsync(values);
      toast.success('Pesanan berhasil dibuat.');
      await router.push({
        pathname: '/checkout/success',
        query: { orderNumber: order.orderNumber, orderId: order.id },
      });
    } catch (error) {
      const message = orderErrorMessage(error, 'Pesanan gagal dibuat. Coba lagi.');
      setServerError(message);
      toast.error(message);
    }
  }

  const cart = cartQuery.data;
  const empty = Boolean(cart && cart.items.length === 0);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/cart" className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink">
          ← Kembali ke Keranjang
        </Link>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Checkout</h1>
        <p className="mt-2 text-sm text-ink-soft sm:text-base">
          Lengkapi alamat pengiriman. Pesanan akan dibuat setelah Anda menekan tombol Buat Pesanan.
        </p>
      </div>

      {cartQuery.isPending ? <LoadingPanel label="Memuat ringkasan pesanan..." /> : null}

      {cartQuery.isError ? (
        <Alert
          title="Ringkasan pesanan tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void cartQuery.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          {cartErrorMessage(cartQuery.error, 'Periksa koneksi internet Anda, lalu coba lagi.')}
        </Alert>
      ) : null}

      {empty ? (
        <Alert
          variant="info"
          title="Keranjang Anda kosong."
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/cart" className={buttonClasses('secondary')}>
                Lihat Keranjang
              </Link>
              <Link href="/catalog" className={buttonClasses('primary')}>
                Jelajahi Katalog
              </Link>
            </div>
          }
        >
          Tambahkan minimal satu produk ke keranjang sebelum melakukan checkout.
        </Alert>
      ) : null}

      {cart && cart.items.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <Card className="space-y-5">
            <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Alamat Pengiriman</h2>
            <CheckoutForm
              defaultName={user?.name ?? ''}
              pending={createOrder.isPending}
              serverError={serverError}
              onSubmit={(values) => void handleSubmit(values)}
            />
          </Card>

          <Card className="space-y-4 lg:sticky lg:top-24">
            <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Ringkasan Pesanan</h2>
            <p className="text-sm text-ink-soft">
              {cart.totalItems} item —{' '}
              <span className="font-body font-semibold tabular-nums text-ink">{formatRupiah(cart.total)}</span>
            </p>
            <ul className="divide-y divide-line border-y border-line">
              {cart.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{item.product.name}</span>
                    <span className="text-xs text-ink-muted">
                      {item.qty} × <span className="font-body tabular-nums">{formatRupiah(item.unitPrice)}</span>
                    </span>
                  </span>
                  <span className="shrink-0 font-body text-sm font-semibold tabular-nums text-ink">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-ink-soft">Total</span>
              <span className="font-body text-base font-semibold tabular-nums text-ink">{formatRupiah(cart.total)}</span>
            </div>
            <p className="text-xs text-ink-muted">
              Total dihitung server saat pesanan dibuat. Stok akan diperiksa ulang pada saat checkout.
            </p>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Checkout | NiagaGrid</title>
        <meta name="description" content="Lengkapi alamat pengiriman dan buat pesanan NiagaGrid." />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <CheckoutView />
      </ProtectedRoute>
    </AppLayout>
  );
}
