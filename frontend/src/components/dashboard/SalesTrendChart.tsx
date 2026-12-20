import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatRupiah,
  formatRupiahCompact,
  trendBucketLabel,
  trendRangeLabel,
} from '@/features/dashboard/format';
import { DASHBOARD_ERROR_TITLE, dashboardErrorMessage } from '@/features/dashboard/messages';
import type { TrendPoint, TrendRange } from '@/features/dashboard/types';
import { RangeSwitcher } from './RangeSwitcher';

interface SalesTrendChartProps {
  range: TrendRange;
  points: TrendPoint[];
  loading: boolean;
  fetching?: boolean;
  error?: unknown;
  onRetry: () => void;
  onRangeChange: (range: TrendRange) => void;
}

export function SalesTrendChart({
  range,
  points,
  loading,
  fetching = false,
  error,
  onRetry,
  onRangeChange,
}: SalesTrendChartProps) {
  const chartData = useMemo(
    () => points.map((point) => ({ ...point, label: trendBucketLabel(point.bucket, range) })),
    [points, range],
  );
  const hasData = points.some((point) => point.revenue > 0 || point.orderCount > 0);
  const totalRevenue = points.reduce((sum, point) => sum + point.revenue, 0);

  return (
    <section aria-labelledby="tren-penjualan" className="h-full">
      <Card className="flex h-full flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="tren-penjualan" className="font-display text-xl font-semibold tracking-tight text-ink">
              Tren Penjualan
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
              <span>{trendRangeLabel(range)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-brand" />
                Revenue (Rp)
              </span>
              {fetching ? (
                <span role="status" className="font-medium text-ink-soft">
                  Memuat...
                </span>
              ) : null}
            </p>
          </div>
          <RangeSwitcher value={range} onChange={onRangeChange} disabled={fetching} />
        </div>

        {error ? (
          <Alert
            title={DASHBOARD_ERROR_TITLE}
            action={
              <Button variant="secondary" onClick={onRetry}>
                Coba Lagi
              </Button>
            }
          >
            {dashboardErrorMessage(error)}
          </Alert>
        ) : loading ? (
          <div role="status" aria-busy="true">
            <span className="sr-only">Memuat tren penjualan...</span>
            <Skeleton className="h-72 w-full rounded-card" />
          </div>
        ) : !hasData ? (
          <div className="flex h-72 flex-col items-center justify-center rounded-card border border-dashed border-line bg-subtle px-4 text-center">
            <p className="text-sm font-medium text-ink">Belum ada data tren pada periode ini.</p>
            <p className="mt-1 text-xs text-ink-muted">Data akan muncul setelah pesanan pertama tercatat.</p>
          </div>
        ) : (
          <>
            <div
              role="img"
              aria-label={`Grafik tren revenue ${trendRangeLabel(range)}, total ${formatRupiah(totalRevenue)}`}
              className="h-72 w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--color-line)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={{ stroke: 'var(--color-line)' }}
                    tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }}
                    minTickGap={16}
                  />
                  <YAxis
                    width={76}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }}
                    tickFormatter={(value) => formatRupiahCompact(Number(value))}
                  />
                  <Tooltip
                    formatter={(value) => [formatRupiah(Number(value)), 'Revenue']}
                    contentStyle={{
                      borderRadius: '0.75rem',
                      borderColor: 'var(--color-line)',
                      backgroundColor: 'var(--color-surface)',
                      fontSize: 12,
                      color: 'var(--color-ink)',
                    }}
                    labelStyle={{ color: 'var(--color-ink-muted)' }}
                    itemStyle={{ color: 'var(--color-ink)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="var(--color-brand)"
                    strokeWidth={2}
                    fill="var(--color-brand)"
                    fillOpacity={0.12}
                    dot={false}
                    activeDot={{ r: 4 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {}
            <ul className="sr-only">
              {chartData.map((point) => (
                <li key={point.bucket}>
                  {point.label}: revenue {formatRupiah(point.revenue)}, {point.orderCount} pesanan.
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
  );
}
