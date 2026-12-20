import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { SellerOrderItemList } from '@/components/seller/SellerOrderItemList';
import { SellerOrderStatusActions } from '@/components/seller/SellerOrderStatusActions';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingPanel } from '@/components/ui/skeleton';
import { formatOrderDateTime } from '@/features/orders/format';
import type { OrderStatus } from '@/features/orders/types';
import { formatRupiah } from '@/features/products/format';
import { sellerOrderErrorMessage } from '@/features/seller-orders/messages';
import { useSellerOrder, useUpdateOrderStatus } from '@/features/seller-orders/queries';
import { ApiError } from '@/lib/api';

function SellerOrderDetailView({ id }: { id: string | undefined }) {
  const orderQuery = useSellerOrder(id);
  const updateStatus = useUpdateOrderStatus(id ?? '');
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleStatus(target: OrderStatus) {
    setActionError(null);
    try {
      await updateStatus.mutateAsync(target);
      toast.success('Status pesanan diperbarui.');
    } catch (error) {
      const message = sellerOrderErrorMessage(error, 'Status pesanan gagal diperbarui.');
      setActionError(message);
      toast.error(message);
      if (error instanceof ApiError && error.statusCode === 409) {
        void orderQuery.refetch();
      }
    }
  }

  if (!id || orderQuery.isPending) return <LoadingPanel label="Memuat detail pesanan..." />;

  if (orderQuery.isError) {
    const statusCode = orderQuery.error instanceof ApiError ? orderQuery.error.statusCode : 0;
    const title =
      statusCode === 404
        ? 'Pesanan/produk tidak ditemukan.'
        : statusCode === 403
          ? 'Anda tidak memiliki akses ke pesanan/produk ini.'
          : 'Pesanan tidak dapat dimuat';
    return (
      <Alert
        title={title}
        action={
          <div className="flex flex-wrap gap-2">
            {statusCode !== 404 && statusCode !== 403 ? (
              <Button variant="secondary" onClick={() => void orderQuery.refetch()}>
                Coba Lagi
              </Button>
            ) : null}
            <Link href="/seller/orders" className={buttonClasses('secondary')}>
              Kembali ke Pesanan Masuk
            </Link>
          </div>
        }
      >
        {sellerOrderErrorMessage(orderQuery.error, 'Periksa koneksi internet Anda, lalu coba lagi.')}
      </Alert>
    );
  }

  const order = orderQuery.data;
  const pendingStatus = updateStatus.isPending ? updateStatus.variables : undefined;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/seller/orders" className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink">
          ← Kembali ke Pesanan Masuk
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
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Dikirim ke</h2>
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
        </dl>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Item Pesanan</h2>
        <SellerOrderItemList items={order.items} />
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Jumlah item</dt>
            <dd className="tabular-nums text-ink">{order.totalItems} item</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-semibold text-ink">Total (item saya)</dt>
            <dd className="font-body text-base font-semibold tabular-nums text-ink">
              {formatRupiah(order.totalAmount)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Ubah Status</h2>
        <p className="text-sm text-ink-soft">
          Hanya transisi yang valid yang ditampilkan. Setiap perubahan status mengirim email ke pembeli.
        </p>
        {actionError ? <Alert title="Status pesanan gagal diubah">{actionError}</Alert> : null}
        <SellerOrderStatusActions
          status={order.status}
          pendingStatus={pendingStatus}
          onSelect={(target) => void handleStatus(target)}
        />
      </Card>
    </div>
  );
}

export default function SellerOrderDetailPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  return (
    <AppLayout variant="workspace" width="detail">
      <Head>
        <title>Detail Pesanan Masuk | NiagaGrid</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ProtectedRoute allowedRoles={['SELLER']}>
        <SellerOrderDetailView id={router.isReady ? id : undefined} />
      </ProtectedRoute>
    </AppLayout>
  );
}
