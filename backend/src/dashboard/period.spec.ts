import {
  buildDayBuckets,
  buildMonthBuckets,
  buildTrendBuckets,
  buildWeekBuckets,
  formatDay,
  formatMonth,
  resolveBucketKey,
  startOfMonth,
  startOfToday,
  startOfWeek,
  trendWindowStart,
} from './period.js';

describe('period', () => {

  const wednesday = new Date(2026, 11, 9, 15, 30, 45, 123);

  describe('startOfToday', () => {
    it('memotong waktu ke 00:00 hari yang sama', () => {
      expect(startOfToday(wednesday)).toEqual(new Date(2026, 11, 9, 0, 0, 0, 0));
    });

    it('tidak mengubah waktu masukan', () => {
      const input = new Date(wednesday.getTime());
      startOfToday(input);
      expect(input).toEqual(wednesday);
    });
  });

  describe('startOfWeek', () => {
    it('memakai Senin sebagai awal minggu', () => {
      expect(startOfWeek(wednesday)).toEqual(new Date(2026, 11, 7, 0, 0, 0, 0));
    });

    it('Senin dikembalikan sebagai dirinya sendiri', () => {
      expect(startOfWeek(new Date(2026, 11, 7, 23, 59))).toEqual(
        new Date(2026, 11, 7, 0, 0, 0, 0),
      );
    });

    it('Minggu masuk ke minggu Senin sebelumnya', () => {
      expect(startOfWeek(new Date(2026, 11, 13, 10, 0))).toEqual(
        new Date(2026, 11, 7, 0, 0, 0, 0),
      );
    });
  });

  describe('startOfMonth', () => {
    it('memotong ke tanggal 1 00:00', () => {
      expect(startOfMonth(wednesday)).toEqual(new Date(2026, 11, 1, 0, 0, 0, 0));
    });
  });

  describe('format', () => {
    it('memformat hari dengan padding nol', () => {
      expect(formatDay(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    });

    it('memformat bulan dengan padding nol', () => {
      expect(formatMonth(new Date(2026, 0, 5))).toBe('2026-01');
    });
  });

  describe('bucket generators', () => {
    it('buildDayBuckets menghasilkan 7 hari menaik berakhir hari ini', () => {
      const buckets = buildDayBuckets(wednesday);
      expect(buckets).toHaveLength(7);
      expect(buckets[0]).toBe('2026-12-03');
      expect(buckets[6]).toBe('2026-12-09');
      expect(buckets).toEqual([...buckets].sort());
    });

    it('buildWeekBuckets menghasilkan 8 Senin menaik berakhir minggu ini', () => {
      const buckets = buildWeekBuckets(wednesday);
      expect(buckets).toHaveLength(8);
      expect(buckets[0]).toBe('2026-10-19');
      expect(buckets[7]).toBe('2026-12-07');
      expect(buckets).toEqual([...buckets].sort());
    });

    it('buildMonthBuckets menghasilkan 12 bulan menaik berakhir bulan ini', () => {
      const february = new Date(2026, 1, 15, 8, 0);
      const buckets = buildMonthBuckets(february);
      expect(buckets).toHaveLength(12);
      expect(buckets[0]).toBe('2025-03');
      expect(buckets[11]).toBe('2026-02');
      expect(buckets).toEqual([...buckets].sort());
    });

    it('buildTrendBuckets memilih generator sesuai range', () => {
      expect(buildTrendBuckets('day', wednesday)).toEqual(buildDayBuckets(wednesday));
      expect(buildTrendBuckets('week', wednesday)).toEqual(buildWeekBuckets(wednesday));
      expect(buildTrendBuckets('month', wednesday)).toEqual(buildMonthBuckets(wednesday));
    });
  });

  describe('trendWindowStart', () => {
    it('day dimulai 6 hari sebelum hari ini', () => {
      expect(trendWindowStart('day', wednesday)).toEqual(new Date(2026, 11, 3, 0, 0, 0, 0));
    });

    it('week dimulai 7 minggu sebelum Senin minggu ini', () => {
      expect(trendWindowStart('week', wednesday)).toEqual(new Date(2026, 9, 19, 0, 0, 0, 0));
    });

    it('month dimulai 11 bulan sebelum bulan ini', () => {
      expect(trendWindowStart('month', wednesday)).toEqual(new Date(2026, 0, 1, 0, 0, 0, 0));
    });
  });

  describe('resolveBucketKey', () => {
    it('memetakan tanggal ke bucket harian', () => {
      expect(resolveBucketKey(new Date(2026, 11, 9, 15, 0), 'day')).toBe('2026-12-09');
    });

    it('memetakan tanggal ke Senin pada bucket mingguan', () => {
      expect(resolveBucketKey(new Date(2026, 11, 13, 15, 0), 'week')).toBe('2026-12-07');
    });

    it('memetakan tanggal ke bucket bulanan', () => {
      expect(resolveBucketKey(new Date(2026, 11, 9, 23, 59), 'month')).toBe('2026-12');
    });
  });
});
