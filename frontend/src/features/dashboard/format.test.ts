import { formatRupiah, formatRupiahCompact, percentageLabel, trendBucketLabel } from './format';

describe('dashboard format', () => {
  it('memformat rupiah penuh dengan pemisah ribuan id-ID', () => {
    expect(formatRupiah(150000)).toBe('Rp 150.000');
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('memformat rupiah ringkas untuk tick grafik', () => {
    expect(formatRupiahCompact(0)).toBe('Rp 0');
    expect(formatRupiahCompact(899000)).toBe('Rp 899 rb');
    expect(formatRupiahCompact(12350000)).toBe('Rp 12,4 jt');
    expect(formatRupiahCompact(89400000)).toBe('Rp 89,4 jt');
  });

  it('membuat label bucket harian, mingguan, dan bulanan tanpa pergeseran zona waktu', () => {
    expect(trendBucketLabel('2026-12-10', 'day')).toBe('10 Des');
    expect(trendBucketLabel('2026-12-07', 'week')).toBe('7 Des');
    expect(trendBucketLabel('2026-12', 'month')).toBe('Des 26');
  });

  it('menghitung persentase dengan aman', () => {
    expect(percentageLabel(0, 0)).toBe('0%');
    expect(percentageLabel(1, 4)).toBe('25%');
  });
});
