import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { LowStockPanel } from '@/components/dashboard/LowStockPanel';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { OrderStatusBreakdown } from '@/components/dashboard/OrderStatusBreakdown';
import { SalesTrendChart } from '@/components/dashboard/SalesTrendChart';
import { TopProductsTable } from '@/components/dashboard/TopProductsTable';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { formatRupiah } from '@/features/dashboard/format';
import { DASHBOARD_ERROR_TITLE, dashboardErrorMessage } from '@/features/dashboard/messages';
import { useDashboardSummary, useDashboardTrend } from '@/features/dashboard/queries';
import type { TrendRange } from '@/features/dashboard/types';

function EmptySalesCard() {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface p-8 text-center motion-safe:transition-colors hover:border-brand">
      <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Belum ada penjualan</h2>
      <p className="mt-2 max-w-md text-sm text-ink-soft">
        Belum ada penjualan. Bagikan katalog Anda untuk mulai berjualan.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/catalog" className={buttonClasses('primary')}>
          Lihat Katalog
        </Link>
        <Link href="/seller/products" className={buttonClasses('secondary')}>
          Kelola Produk
        </Link>
      </div>
    </div>
  );
}

export default function SellerDashboardPage() {
  const [range, setRange] = useState<TrendRange>('day');
  const summary = useDashboardSummary();
  const trend = useDashboardTrend(range);

  const data = summary.data;
  const summaryLoading = summary.isPending && !data;
  const summaryError = summary.isError ? summary.error : undefined;
  const trendLoading = trend.isPending && trend.data === undefined;

  const hasNoSales = Boolean(
    data && data.topProducts.length === 0 && data.orderStatusBreakdown.every((entry) => entry.count === 0),
  );

  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Dashboard Penjualan | NiagaGrid</title>
        <meta
          name="description"
          content="Pantau revenue, tren penjualan, produk terlaris, stok menipis, dan status pesanan Anda."
        />
      </Head>

      <ProtectedRoute allowedRoles={['SELLER']}>
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-display text-xs font-medium tracking-tight text-seller">Area Penjual</p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Dashboard Penjualan</h1>
              <p className="mt-2 text-sm text-ink-soft sm:text-base">
                Ringkasan performa toko Anda: revenue, pesanan, produk terlaris, dan stok menipis.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/seller/orders" className={buttonClasses('secondary')}>
                Pesanan Masuk
              </Link>
              <Link href="/seller/inventory" className={buttonClasses('secondary')}>
                Inventaris
              </Link>
            </div>
          </div>

          {summaryError ? (
            <Alert
              title={DASHBOARD_ERROR_TITLE}
              action={
                <Button variant="secondary" onClick={() => void summary.refetch()}>
                  Coba Lagi
                </Button>
              }
            >
              {dashboardErrorMessage(summaryError)}
            </Alert>
          ) : null}

          {!summaryError ? (
            <section aria-label="Ringkasan penjualan" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                label="Revenue Hari Ini"
                value={formatRupiah(data?.revenue.today ?? 0)}
                loading={summaryLoading}
              />
              <MetricCard
                label="Revenue Minggu Ini"
                value={formatRupiah(data?.revenue.thisWeek ?? 0)}
                loading={summaryLoading}
              />
              <MetricCard
                label="Revenue Bulan Ini"
                value={formatRupiah(data?.revenue.thisMonth ?? 0)}
                loading={summaryLoading}
              />
              <MetricCard
                label="Pesanan Hari Ini"
                value={String(data?.orderCount.today ?? 0)}
                hint="jumlah pesanan unik"
                loading={summaryLoading}
              />
              <MetricCard
                label="Pesanan Minggu Ini"
                value={String(data?.orderCount.thisWeek ?? 0)}
                hint="jumlah pesanan unik"
                loading={summaryLoading}
              />
              <MetricCard
                label="Pesanan Bulan Ini"
                value={String(data?.orderCount.thisMonth ?? 0)}
                hint="jumlah pesanan unik"
                loading={summaryLoading}
              />
            </section>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-12">
            <div className={summaryError ? 'lg:col-span-12' : 'lg:col-span-8'}>
              <SalesTrendChart
                range={range}
                points={trend.data?.points ?? []}
                loading={trendLoading}
                fetching={trend.isFetching}
                error={trend.isError ? trend.error : undefined}
                onRetry={() => void trend.refetch()}
                onRangeChange={setRange}
              />
            </div>
            {!summaryError ? (
              <div className="lg:col-span-4">
                <OrderStatusBreakdown breakdown={data?.orderStatusBreakdown ?? []} loading={summaryLoading} />
              </div>
            ) : null}
          </div>

          {!summaryError ? (
            summaryLoading ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <TopProductsTable products={[]} loading />
                </div>
                <div className="lg:col-span-5">
                  <LowStockPanel products={[]} loading />
                </div>
              </div>
            ) : hasNoSales ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <EmptySalesCard />
                </div>
                <div className="lg:col-span-5">
                  <LowStockPanel products={data?.lowStockProducts ?? []} />
                </div>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <TopProductsTable products={data?.topProducts ?? []} />
                </div>
                <div className="lg:col-span-5">
                  <LowStockPanel products={data?.lowStockProducts ?? []} />
                </div>
              </div>
            )
          ) : null}
        </div>
      </ProtectedRoute>
    </AppLayout>
  );
}
