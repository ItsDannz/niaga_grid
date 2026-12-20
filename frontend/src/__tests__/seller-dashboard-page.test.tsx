

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import SellerDashboardPage from '@/pages/seller/dashboard';

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/seller/dashboard',
    query: {},
    isReady: true,
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

const seller = {
  id: 's1',
  email: 'seller@contoh.com',
  name: 'Budi Seller',
  role: 'SELLER',
  createdAt: '2026-12-06T08:00:00.000Z',
};

const summary = {
  revenue: { today: 899000, thisWeek: 12350000, thisMonth: 89400000 },
  orderCount: { today: 3, thisWeek: 41, thisMonth: 210 },
  topProducts: [
    { productId: 'p1', name: 'Headphone Bluetooth', sku: 'ELK-HEAD-01', qtySold: 42, revenue: 4200000 },
    { productId: 'p2', name: 'Kemeja Flanel', sku: 'FSH-KMJ-02', qtySold: 27, revenue: 2700000 },
  ],
  lowStockProducts: [
    { id: 'p3', name: 'Rak Serbaguna', sku: 'RUM-RAK-03', stock: 5, thumbnail: null },
  ],
  orderStatusBreakdown: [
    { status: 'PENDING', count: 3 },
    { status: 'PROCESSING', count: 5 },
    { status: 'SHIPPED', count: 2 },
    { status: 'DELIVERED', count: 20 },
    { status: 'CANCELLED', count: 1 },
  ],
};

const emptySummary = {
  revenue: { today: 0, thisWeek: 0, thisMonth: 0 },
  orderCount: { today: 0, thisWeek: 0, thisMonth: 0 },
  topProducts: [],
  lowStockProducts: [],
  orderStatusBreakdown: [
    { status: 'PENDING', count: 0 },
    { status: 'PROCESSING', count: 0 },
    { status: 'SHIPPED', count: 0 },
    { status: 'DELIVERED', count: 0 },
    { status: 'CANCELLED', count: 0 },
  ],
};

const dayTrend = {
  range: 'day',
  points: [
    { bucket: '2026-12-08', revenue: 0, orderCount: 0 },
    { bucket: '2026-12-09', revenue: 150000, orderCount: 1 },
    { bucket: '2026-12-10', revenue: 899000, orderCount: 3 },
  ],
};

const weekTrend = {
  range: 'week',
  points: [{ bucket: '2026-12-07', revenue: 12350000, orderCount: 41 }],
};

function routes(overrides: Record<string, () => { status: number; body?: unknown }> = {}) {
  return {
    '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
    '/api/seller/dashboard': () => ({ status: 200, body: summary }),
    '/api/seller/dashboard/trend?range=day': () => ({ status: 200, body: dayTrend }),
    '/api/seller/dashboard/trend?range=week': () => ({ status: 200, body: weekTrend }),
    ...overrides,
  };
}

describe('SellerDashboardPage', () => {
  it('menampilkan kartu metrik, grafik tren, top produk, low stock, dan breakdown status', async () => {
    installFetchMock(routes());

    renderWithProviders(<SellerDashboardPage />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard Penjualan' })).toBeInTheDocument();
    expect(await screen.findByText('Headphone Bluetooth')).toBeInTheDocument();

    expect(screen.getByText('Revenue Hari Ini')).toBeInTheDocument();
    expect(screen.getByText('Rp 899.000')).toBeInTheDocument();
    expect(screen.getByText('Rp 12.350.000')).toBeInTheDocument();
    expect(screen.getByText('Rp 89.400.000')).toBeInTheDocument();
    expect(screen.getByText('Pesanan Hari Ini')).toBeInTheDocument();

    expect(screen.getByText('Kemeja Flanel')).toBeInTheDocument();
    expect(screen.getByText('FSH-KMJ-02')).toBeInTheDocument();

    expect(screen.getByText('Rak Serbaguna')).toBeInTheDocument();
    expect(screen.getByText('Stok menipis')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kelola Inventaris' })).toHaveAttribute('href', '/seller/inventory');

    expect(screen.getByRole('heading', { name: 'Status Pesanan' })).toBeInTheDocument();
    expect(screen.getByText('DELIVERED')).toBeInTheDocument();
    expect(screen.getByText('CANCELLED')).toBeInTheDocument();

    expect(screen.getByRole('img', { name: /Grafik tren revenue 7 hari terakhir/ })).toBeInTheDocument();
  });

  it('mengganti range tren memanggil endpoint tren dengan range baru', async () => {
    const calls = installFetchMock(routes());

    renderWithProviders(<SellerDashboardPage />);
    await screen.findByText('Headphone Bluetooth');

    await userEvent.click(screen.getByRole('button', { name: 'Minggu' }));

    await waitFor(() =>
      expect(calls.map((call) => call.url)).toContain('/api/seller/dashboard/trend?range=week'),
    );
    expect(screen.getByRole('button', { name: 'Minggu' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('menampilkan empty state saat belum ada penjualan', async () => {
    const calls = installFetchMock(
      routes({
        '/api/seller/dashboard': () => ({ status: 200, body: emptySummary }),
        '/api/seller/dashboard/trend?range=day': () => ({
          status: 200,
          body: {
            range: 'day',
            points: [
              { bucket: '2026-12-09', revenue: 0, orderCount: 0 },
              { bucket: '2026-12-10', revenue: 0, orderCount: 0 },
            ],
          },
        }),
      }),
    );

    renderWithProviders(<SellerDashboardPage />);

    expect(await screen.findByRole('heading', { name: 'Belum ada penjualan' })).toBeInTheDocument();
    expect(
      screen.getByText('Belum ada penjualan. Bagikan katalog Anda untuk mulai berjualan.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lihat Katalog' })).toHaveAttribute('href', '/catalog');
    expect(screen.getByText('Semua stok aman.')).toBeInTheDocument();
    expect(screen.getByText('Belum ada data tren pada periode ini.')).toBeInTheDocument();
    expect(calls.length).toBeGreaterThan(0);
  });

  it('menampilkan error load dan tombol Coba Lagi saat ringkasan gagal', async () => {
    installFetchMock(
      routes({
        '/api/seller/dashboard': () => ({ status: 500, body: { message: 'Server error' } }),
      }),
    );

    renderWithProviders(<SellerDashboardPage />);

    expect(await screen.findByText('Gagal memuat data dashboard.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeInTheDocument();
  });
});
