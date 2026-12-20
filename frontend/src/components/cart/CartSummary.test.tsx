

import { render, screen } from '@testing-library/react';
import type { CartResponse } from '@/features/cart/types';
import { CartSummary } from './CartSummary';

function cart(overrides: Partial<CartResponse> = {}): CartResponse {
  return {
    id: 'c1',
    customerId: 'u1',
    items: [],
    total: 0,
    totalItems: 0,
    updatedAt: '2026-12-09T08:00:00.000Z',
    ...overrides,
  };
}

const filled = cart({
  total: 380000,
  totalItems: 2,
  items: [
    {
      id: 'ci1',
      productId: 'p1',
      qty: 2,
      unitPrice: 150000,
      lineTotal: 300000,
      product: {
        id: 'p1',
        slug: 'headphone',
        name: 'Headphone',
        price: 150000,
        stock: 5,
        isActive: true,
        thumbnail: null,
      },
    },
  ],
});

describe('CartSummary', () => {
  it('menampilkan total dan jumlah item dari server serta CTA checkout', () => {
    render(<CartSummary cart={filled} />);

    expect(screen.getByText('Total (2 item)')).toBeInTheDocument();
    expect(screen.getByText('Rp 380.000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Checkout' })).toHaveAttribute('href', '/checkout');
  });

  it('saat kosong: checkout dinonaktifkan dan diarahkan ke katalog', () => {
    render(<CartSummary cart={cart()} />);

    expect(screen.queryByRole('link', { name: 'Checkout' })).not.toBeInTheDocument();
    expect(screen.getByText('Checkout')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('link', { name: 'Jelajahi Katalog' })).toHaveAttribute('href', '/catalog');
  });
});
