import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { OrderItemList } from '@/components/orders/OrderItemList';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingPanel } from '@/components/ui/skeleton';
import { focusRing } from '@/components/ui/styles';
import { formatOrderDateTime } from '@/features/orders/format';
import { orderErrorMessage } from '@/features/orders/messages';
import { useCancelOrder, useOrder, usePayOrder } from '@/features/orders/queries';
import { PAYMENT_METHOD_LABELS } from '@/features/orders/types';
import { formatRupiah } from '@/features/products/format';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';

function OrderDetailView({ id }: { id: string | undefined }) {
  const orderQuery = useOrder(id);
  const cancelOrder = useCancelOrder(id ?? '');
  const payOrder = usePayOrder(id ?? '');
  const [cancelError, setCancelError] = useState<string | null>(null);

  async function handlePay() {
    try {
      await payOrder.mutateAsync();
      toast.success('Pembayaran berhasil (simulasi).');
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Pembayaran gagal diproses.'));
    }
  }

  async function handleCancel() {
    if (!window.confirm('Batalkan pesanan ini? Stok akan dikembalikan.')) return;
    setCancelError(null);
    try {
      await cancelOrder.mutateAsync();
      toast.success('Pesanan berhasil dibatalkan.');
    } catch (error) {
      const message = orderErrorMessage(error, 'Pesanan gagal dibatalkan.');
      setCancelError(message);
      toast.error(message);
    }
  }

  if (!id || orderQuery.isPending) return <LoadingPanel label="Memuat detail pesanan..." />;

  if (orderQuery.isError) {
    const status = orderQuery.error instanceof ApiError ? orderQuery.error.statusCode : 0;
    const title =
      status === 404 ? 'Pesanan tidak ditemukan.' : status === 403 ? 'Akses ditolak.' : 'Pesanan tidak dapat dimuat';
    return (
      <Alert
        title={title}
        action={
          <div className="flex flex-wrap gap-2">
            {status !== 404 && status !== 403 ? (
              <Button variant="secondary" onClick={() => void orderQuery.refetch()}>
                Coba Lagi
              </Button>
            ) : null}
            <Link href="/orders" className={buttonClasses('secondary')}>
              Kembali ke Pesanan
            </Link>
          </div>
        }
      >
        {orderErrorMessage(orderQuery.error, 'Periksa koneksi internet Anda, lalu coba lagi.')}
      </Alert>
    );
  }

  const order = orderQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/orders" className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink">
          ← Kembali ke Pesanan
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            Pesanan <span className="font-mono tabular-nums">{order.orderNumber}</span>
          </h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-2 text-sm text-ink-soft">Dibuat {formatOrderDateTime(order.createdAt)}</p>
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Alamat Pengiriman</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Nama Penerima</dt>
            <dd className="font-medium text-ink">{order.shippingName}</dd>
          </div>
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">No. Telepon</dt>
            <dd className="font-medium tabular-nums text-ink">{order.shippingPhone}</dd>
          </div>
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Alamat</dt>
            <dd className="whitespace-pre-line text-ink">{order.shippingAddress}</dd>
          </div>
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Kota</dt>
            <dd className="text-ink">{order.shippingCity}</dd>
          </div>
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Kode Pos</dt>
            <dd className="tabular-nums text-ink">{order.shippingPostalCode}</dd>
          </div>
          {order.shippingLatitude != null && order.shippingLongitude != null ? (
            <div className="contents">
              <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Koordinat</dt>
              <dd>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${order.shippingLatitude}&mlon=${order.shippingLongitude}#map=16/${order.shippingLatitude}/${order.shippingLongitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    'text-sm font-medium text-ink underline decoration-brand decoration-2 underline-offset-4 hover:text-ink-soft',
                    focusRing,
                  )}
                >
                  Lihat titik di peta ({order.shippingLatitude.toFixed(5)}, {order.shippingLongitude.toFixed(5)})
                </a>
              </dd>
            </div>
          ) : null}
        </dl>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Pembayaran & Estimasi Pengiriman</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-[12rem_minmax(0,1fr)]">
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Metode Pembayaran</dt>
            <dd className="font-medium text-ink">
              {order.paymentMethod ? PAYMENT_METHOD_LABELS[order.paymentMethod] : 'Transfer Bank'}
            </dd>
          </div>
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Status Pembayaran</dt>
            <dd>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-badge px-2.5 py-1 text-xs font-medium text-ink',
                  order.paymentStatus === 'PAID' ? 'bg-success/10' : 'bg-warning/10',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 rounded-full',
                    order.paymentStatus === 'PAID' ? 'bg-success' : 'bg-warning',
                  )}
                />
                {order.paymentStatus === 'PAID' ? 'LUNAS (PAID)' : 'BELUM DIBAYAR (UNPAID)'}
              </span>
            </dd>
          </div>
          <div className="contents">
            <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Estimasi Tiba</dt>
            <dd className="font-medium text-ink">
              {order.estimatedDaysMin != null && order.estimatedDaysMax != null
                ? `${order.estimatedDaysMin}–${order.estimatedDaysMax} hari kerja sejak pesanan dibuat`
                : 'Dihitung dari alamat toko saat pesanan dibuat'}
            </dd>
          </div>
          {order.paidAt ? (
            <div className="contents">
              <dt className="font-display text-xs font-medium tracking-tight text-ink-muted">Dibayar Pada</dt>
              <dd className="text-ink">{formatOrderDateTime(order.paidAt)}</dd>
            </div>
          ) : null}
        </dl>
        {order.paymentStatus !== 'PAID' && order.status !== 'CANCELLED' ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <Button loading={payOrder.isPending} onClick={() => void handlePay()}>
              Bayar Sekarang (Simulasi)
            </Button>
            <p className="text-xs text-ink-muted">Tidak ada transaksi uang sungguhan; status pembayaran disimulasikan.</p>
          </div>
        ) : null}
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Item Pesanan</h2>
        <OrderItemList items={order.items} />
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd className="font-body tabular-nums text-ink">{formatRupiah(order.subtotal)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Ongkir</dt>
            <dd className="font-body tabular-nums text-ink">{formatRupiah(order.shippingCost ?? 0)}</dd>
          </div>
          {(order.discount ?? 0) > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-soft">
                {order.voucherScope === 'PRODUCT' ? 'Diskon barang' : 'Diskon ongkir'}
                {order.voucherCode ? <span className="ml-1 font-mono text-xs">({order.voucherCode})</span> : null}
              </dt>
              <dd className="font-body tabular-nums text-success">−{formatRupiah(order.discount ?? 0)}</dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <dt className="font-semibold text-ink">Total</dt>
            <dd className="font-body text-base font-semibold tabular-nums text-ink">{formatRupiah(order.total)}</dd>
          </div>
        </dl>
      </Card>

      {order.status === 'PENDING' ? (
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Batalkan Pesanan</h2>
          <p className="text-sm text-ink-soft">
            Pesanan masih berstatus PENDING. Bila dibatalkan, stok produk akan dikembalikan dan email pembatalan akan
            dikirim.
          </p>
          {cancelError ? <Alert title="Pesanan gagal dibatalkan">{cancelError}</Alert> : null}
          <Button variant="danger" loading={cancelOrder.isPending} onClick={() => void handleCancel()}>
            Batalkan Pesanan
          </Button>
        </Card>
      ) : null}
    </div>
  );
}

export default function OrderDetailPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  return (
    <AppLayout variant="workspace" width="detail">
      <Head>
        <title>Detail Pesanan | NiagaGrid</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <OrderDetailView id={router.isReady ? id : undefined} />
      </ProtectedRoute>
    </AppLayout>
  );
}
