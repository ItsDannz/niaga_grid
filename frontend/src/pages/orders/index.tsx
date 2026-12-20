import { useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { EMPTY_ORDER_FILTERS, OrderFilters, type OrderFilterValues } from '@/components/orders/OrderFilters';
import { OrderPagination } from '@/components/orders/OrderPagination';
import { OrderRow } from '@/components/orders/OrderRow';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { endOfDayIso, startOfDayIso } from '@/features/orders/format';
import { ordersListErrorMessage } from '@/features/orders/messages';
import { useOrders } from '@/features/orders/queries';
import type { OrdersQuery } from '@/features/orders/types';

const PAGE_SIZE = 10;

function OrdersSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">Memuat riwayat pesanan...</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="space-y-3">
          <Skeleton className="h-5 w-2/5 rounded-badge" />
          <Skeleton className="h-4 w-3/5 rounded-badge" />
        </Card>
      ))}
    </div>
  );
}

function OrdersView() {
  const [filters, setFilters] = useState<OrderFilterValues>(EMPTY_ORDER_FILTERS);
  const [page, setPage] = useState(1);

  const query = useMemo<OrdersQuery>(
    () => ({
      status: filters.status || undefined,
      startDate: startOfDayIso(filters.startDate),
      endDate: endOfDayIso(filters.endDate),
      page,
      limit: PAGE_SIZE,
    }),
    [filters, page],
  );

  const ordersQuery = useOrders(query);
  const hasFilters = Boolean(filters.status || filters.startDate || filters.endDate);
  const initialLoading = ordersQuery.isPending && !ordersQuery.data;
  const orders = ordersQuery.data?.data ?? [];

  function patchFilters(patch: Partial<OrderFilterValues>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  }

  function resetFilters() {
    setFilters(EMPTY_ORDER_FILTERS);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Pesanan Saya</h1>
        <p className="mt-2 text-sm text-ink-soft sm:text-base">
          Pantau status pesanan Anda, buka detailnya, atau batalkan pesanan yang masih menunggu diproses.
        </p>
      </div>

      <OrderFilters
        value={filters}
        disabled={ordersQuery.isFetching}
        onChange={patchFilters}
        onReset={resetFilters}
      />

      {ordersQuery.isError ? (
        <Alert
          title="Riwayat pesanan tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void ordersQuery.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          {ordersListErrorMessage(ordersQuery.error)}
        </Alert>
      ) : null}

      {initialLoading ? <OrdersSkeleton /> : null}

      {ordersQuery.data && orders.length === 0 ? (
        <Card className="space-y-3 text-center">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
            {hasFilters ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan'}
          </h2>
          <p className="text-sm text-ink-soft">
            {hasFilters
              ? 'Ubah status atau rentang tanggal, lalu coba lagi.'
              : 'Belum ada pesanan. Mulai belanja sekarang.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {hasFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                Reset Filter
              </Button>
            ) : null}
            <Link href="/catalog" className={buttonClasses('primary')}>
              Jelajahi Katalog
            </Link>
          </div>
        </Card>
      ) : null}

      {ordersQuery.data && orders.length > 0 ? (
        <>
          <Card className="p-0" aria-busy={ordersQuery.isFetching}>
            <h2 className="sr-only">Daftar pesanan</h2>
            <ul className="divide-y divide-line">
              {orders.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          </Card>

          <OrderPagination
            meta={ordersQuery.data.meta}
            onPageChange={setPage}
            disabled={ordersQuery.isFetching}
            isFetching={ordersQuery.isFetching}
          />
        </>
      ) : null}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Pesanan Saya | NiagaGrid</title>
        <meta name="description" content="Riwayat dan status pesanan Anda di NiagaGrid." />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <OrdersView />
      </ProtectedRoute>
    </AppLayout>
  );
}
