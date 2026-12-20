

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import HomePage from '@/pages/index';

jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', replace: jest.fn() }) }));

describe('HomePage', () => {
  it('kegagalan bootstrap sesi menampilkan panel Coba Lagi di beranda', async () => {
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 500 }),
      '/api/categories': () => ({ status: 200, body: { data: [] } }),
      '/api/products?sort=newest&page=1&limit=4': () => ({
        status: 200,
        body: { data: [], meta: { total: 0, page: 1, limit: 4, totalPages: 0 } },
      }),
    });

    renderWithProviders(<HomePage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sesi tidak dapat diperiksa');
    expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeEnabled();
  });
});
