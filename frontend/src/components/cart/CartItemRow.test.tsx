

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CartItemResponse } from '@/features/cart/types';
import { CartItemRow } from './CartItemRow';

function item(overrides: Partial<CartItemResponse> = {}): CartItemResponse {
  return {
    id: 'ci1',
    productId: 'p1',
    qty: 2,
    unitPrice: 150000,
    lineTotal: 300000,
    product: {
      id: 'p1',
      slug: 'headphone-bluetooth-pro',
      name: 'Headphone Bluetooth Pro',
      price: 150000,
      stock: 3,
      isActive: true,
      thumbnail: null,
    },
    ...overrides,
  };
}

describe('CartItemRow', () => {
  it('menampilkan qty, harga satuan, lineTotal server, dan tautan produk', () => {
    render(<CartItemRow item={item()} onUpdateQty={jest.fn()} onRemove={jest.fn()} />);

    expect(screen.getByLabelText('Qty')).toHaveValue(2);
    expect(screen.getByText('Rp 150.000')).toBeInTheDocument();
    expect(screen.getByText('Rp 300.000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Headphone Bluetooth Pro' })).toHaveAttribute(
      'href',
      '/products/headphone-bluetooth-pro',
    );
  });

  it('menaikkan qty selama tidak melebihi stok dan menonaktifkan tombol plus di batas stok', async () => {
    const onUpdateQty = jest.fn();
    const { rerender } = render(<CartItemRow item={item()} onUpdateQty={onUpdateQty} onRemove={jest.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Tambah jumlah Headphone Bluetooth Pro' }));
    expect(onUpdateQty).toHaveBeenCalledWith('ci1', 3);

    rerender(<CartItemRow item={item({ qty: 3 })} onUpdateQty={onUpdateQty} onRemove={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Tambah jumlah Headphone Bluetooth Pro' })).toBeDisabled();
  });

  it('menampilkan pesan saat qty yang diketik melebihi stok dan tidak memanggil server', async () => {
    const onUpdateQty = jest.fn();
    render(<CartItemRow item={item()} onUpdateQty={onUpdateQty} onRemove={jest.fn()} />);
    const input = screen.getByLabelText('Qty');

    await userEvent.clear(input);
    await userEvent.type(input, '9');
    await userEvent.tab();

    expect(screen.getByRole('alert')).toHaveTextContent('Jumlah melebihi stok tersedia (3).');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(onUpdateQty).not.toHaveBeenCalled();
  });

  it('menampilkan error server dan status menghapus', () => {
    const { rerender } = render(
      <CartItemRow item={item()} error="Jumlah melebihi stok tersedia." onUpdateQty={jest.fn()} onRemove={jest.fn()} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Jumlah melebihi stok tersedia.');

    rerender(<CartItemRow item={item()} removing onUpdateQty={jest.fn()} onRemove={jest.fn()} />);
    expect(screen.getByRole('button', { name: /Menghapus/ })).toBeDisabled();
  });
});
