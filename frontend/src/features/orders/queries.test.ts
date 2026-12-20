import { endOfDayIso, startOfDayIso } from './format';
import { buildOrdersPath } from './queries';

describe('buildOrdersPath', () => {
  it('menyertakan filter dan pagination', () => {
    expect(
      buildOrdersPath({
        status: 'PENDING',
        startDate: '2026-12-01T00:00:00.000Z',
        endDate: '2026-12-09T23:59:59.999Z',
        page: 2,
        limit: 10,
      }),
    ).toBe(
      '/orders?status=PENDING&startDate=2026-12-01T00%3A00%3A00.000Z&endDate=2026-12-09T23%3A59%3A59.999Z&page=2&limit=10',
    );
  });

  it('membuang filter kosong dan memakai default page/limit', () => {
    expect(buildOrdersPath({ status: undefined, startDate: '', endDate: '   ' })).toBe('/orders?page=1&limit=10');
  });
});

describe('rentang tanggal filter', () => {
  it('mengubah input tanggal menjadi awal dan akhir hari dalam ISO', () => {
    const start = startOfDayIso('2026-12-01');
    const end = endOfDayIso('2026-12-09');

    expect(start).toBe(new Date('2026-12-01T00:00:00').toISOString());
    expect(end).toBe(new Date('2026-12-09T23:59:59.999').toISOString());
  });

  it('mengembalikan undefined untuk nilai kosong', () => {
    expect(startOfDayIso('')).toBeUndefined();
    expect(endOfDayIso('')).toBeUndefined();
  });
});
