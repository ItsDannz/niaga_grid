

import { render, screen } from '@testing-library/react';
import type { ProductSummary } from '@/features/products/types';
import { ProductCard } from './ProductCard';

jest.mock('@/features/wishlist/use-wishlist-toggle', () => ({
  useWishlistToggle: () => ({ isWishlisted: false, pending: false, toggle: jest.fn() }),
}));

function product(overrides: Partial<ProductSummary> = {}): ProductSummary {
  return {
    id: 'p1',
    slug: 'headphone-bluetooth-pro',
    name: 'Headphone Bluetooth Pro',
    price: 899000,
    stock: 25,
    soldCount: 42,
    isActive: true,
    category: { id: 'c1', name: 'Elektronik', slug: 'elektronik', createdAt: '2026-12-06T08:00:00.000Z' },
    thumbnail: null,
    createdAt: '2026-12-06T08:00:00.000Z',
    updatedAt: '2026-12-06T08:00:00.000Z',
    ...overrides,
  };
}

describe('ProductCard', () => {
  it('menampilkan nama, harga, kategori, dan tautan detail', () => {
    render(<ProductCard product={product()} />);

    expect(screen.getByRole('link', { name: /Headphone Bluetooth Pro/ })).toHaveAttribute(
      'href',
      '/products/headphone-bluetooth-pro',
    );
    expect(screen.getByText('Rp 899.000')).toBeInTheDocument();
    expect(screen.getByText('Elektronik')).toBeInTheDocument();
    expect(screen.getByText('Stok 25')).toBeInTheDocument();
    expect(screen.getByText('42 terjual')).toBeInTheDocument();
  });

  it('menandai stok habis dan stok menipis', () => {
    const { rerender } = render(<ProductCard product={product({ stock: 0 })} />);
    expect(screen.getByText('Stok habis')).toBeInTheDocument();

    rerender(<ProductCard product={product({ stock: 4 })} />);
    expect(screen.getByText('Stok tersisa 4')).toBeInTheDocument();
  });

  it('menampilkan placeholder saat produk tidak punya gambar', () => {
    render(<ProductCard product={product({ thumbnail: null })} />);

    expect(screen.getByRole('img', { name: 'Gambar Headphone Bluetooth Pro tidak tersedia' })).toBeInTheDocument();
  });
});
