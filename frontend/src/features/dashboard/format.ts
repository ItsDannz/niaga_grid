import type { TrendRange } from './types';

export { formatRupiah } from '@/features/products/format';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatRupiahCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `Rp ${trimDecimal(value / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `Rp ${trimDecimal(value / 1_000_000)} jt`;
  if (abs >= 1_000) return `Rp ${trimDecimal(value / 1_000)} rb`;
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function trimDecimal(value: number): string {
  return value.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

export function trendBucketLabel(bucket: string, range: TrendRange): string {
  if (range === 'month') {
    const [year, month] = bucket.split('-').map(Number);
    return `${MONTHS_SHORT[month - 1] ?? bucket} ${String(year).slice(2)}`;
  }
  const [, month, day] = bucket.split('-').map(Number);
  return `${day} ${MONTHS_SHORT[month - 1] ?? bucket}`;
}

export function trendRangeLabel(range: TrendRange): string {
  if (range === 'day') return '7 hari terakhir';
  if (range === 'week') return '8 minggu terakhir';
  return '12 bulan terakhir';
}

export function percentageLabel(count: number, total: number): string {
  if (total <= 0) return '0%';
  return `${Math.round((count / total) * 100)}%`;
}
