import { useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { SellerOrderFilters } from '@/components/seller/SellerOrderFilters';
import { SellerOrderRow } from '@/components/seller/SellerOrderRow';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { OrderStatus } from '@/features/orders/types';
import { sellerOrdersListErrorMessage } from '@/features/seller-orders/messages';
import { useSellerOrders } from '@/features/seller-orders/queries';
import type { SellerOrdersQuery } from '@/features/seller-orders/types';

const PAGE_SIZE = 10;

function OrdersSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">Memuat pesanan masuk...</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="space-y-3">
          <Skeleton className="h-5 w-2/5 rounded-badge" />
          <Skeleton className="h-4 w-3/5 rounded-badge" />
        </Card>
      ))}
    </div>
  );
}

function SellerOrdersView() {
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [page, setPage] = useState(1);

  const query = useMemo<SellerOrdersQuery>(
    () => ({ status: status || undefined, page, limit: PAGE_SIZE }),
    [status, page],
  );

  const ordersQuery = useSellerOrders(query);
  const initialLoading = ordersQuery.isPending && !ordersQuery.data;
  const orders = ordersQuery.data?.data ?? [];

  function changeStatus(next: '' | OrderStatus) {
    setStatus(next);
    setPage(1);
  }

  function resetFilters() {
    setStatus('');
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-display text-xs font-medium tracking-tight text-seller">Area Penjual</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Pesanan Masuk</h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Pesanan yang memuat produk Anda. Buka detail untuk memproses pengiriman atau membatalkan pesanan.
          </p>
        </div>
        <Link href="/seller/inventory" className={buttonClasses('secondary')}>
          Kelola Inventaris
        </Link>
      </div>

      <SellerOrderFilters
        status={status}
        meta={ordersQuery.data?.meta}
        disabled={ordersQuery.isFetching}
        isFetching={ordersQuery.isFetching}
        onChange={changeStatus}
        onReset={resetFilters}
        onPageChange={setPage}
      />

      {ordersQuery.isError ? (
        <Alert
          title="Pesanan masuk tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void ordersQuery.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          {sellerOrdersListErrorMessage(ordersQuery.error)}
        </Alert>
      ) : null}

      {initialLoading ? <OrdersSkeleton /> : null}

      {ordersQuery.data && orders.length === 0 ? (
        <Card className="space-y-3 text-center">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {status ? 'Tidak ada pesanan dengan status ini' : 'Belum ada pesanan masuk'}
          </h2>
          <p className="text-sm text-ink-soft">
            {status
              ? 'Ubah filter status atau reset untuk melihat seluruh pesanan.'
              : 'Belum ada pesanan masuk. Bagikan katalog Anda untuk mulai berjualan.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {status ? (
              <Button variant="secondary" onClick={resetFilters}>
                Reset Filter
              </Button>
            ) : (
              <Link href="/catalog" className={buttonClasses('primary')}>
                Lihat Katalog
              </Link>
            )}
          </div>
        </Card>
      ) : null}

      {ordersQuery.data && orders.length > 0 ? (
        <Card className="p-0" aria-busy={ordersQuery.isFetching}>
          <h2 className="sr-only">Daftar pesanan masuk</h2>
          <ul className="divide-y divide-line">
            {orders.map((order) => (
              <SellerOrderRow key={order.id} order={order} />
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

export default function SellerOrdersPage() {
  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Pesanan Masuk | NiagaGrid</title>
        <meta name="description" content="Pesanan yang memuat produk Anda di NiagaGrid." />
      </Head>
      <ProtectedRoute allowedRoles={['SELLER']}>
        <SellerOrdersView />
      </ProtectedRoute>
    </AppLayout>
  );
}
