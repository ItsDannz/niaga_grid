

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { InventoryProduct } from '@/features/inventory/types';
import { StockEditor } from './StockEditor';

const product: InventoryProduct = {
  id: 'p1',
  name: 'Headphone Bluetooth',
  sku: 'ELK-HEAD-01',
  stock: 7,
  isActive: true,
  soldCount: 3,
  lowStock: true,
  outOfStock: false,
  thumbnail: null,
  updatedAt: '2026-12-09T08:00:00.000Z',
};

describe('StockEditor', () => {
  it('menampilkan aksi Ubah dan Tandai Habis pada state default', () => {
    render(<StockEditor product={product} saving={false} onSave={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tandai habis Headphone Bluetooth' })).toBeInTheDocument();
  });

  it('menampilkan input saat Ubah ditekan', async () => {
    render(<StockEditor product={product} saving={false} onSave={jest.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' }));

    expect(screen.getByLabelText('Stok Headphone Bluetooth')).toHaveValue(7);
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeEnabled();
  });

  it('menolak stok negatif dan tidak memanggil onSave', async () => {
    const onSave = jest.fn();
    render(<StockEditor product={product} saving={false} onSave={onSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' }));
    const input = screen.getByLabelText('Stok Headphone Bluetooth');
    await userEvent.clear(input);
    await userEvent.type(input, '-1');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Stok tidak boleh negatif.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('menyimpan stok valid', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(<StockEditor product={product} saving={false} onSave={onSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' }));
    const input = screen.getByLabelText('Stok Headphone Bluetooth');
    await userEvent.clear(input);
    await userEvent.type(input, '12');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith(12));
  });

  it('Tandai Habis langsung menyimpan stok 0', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(<StockEditor product={product} saving={false} onSave={onSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Tandai habis Headphone Bluetooth' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith(0));
  });

  it('menonaktifkan aksi saat penyimpanan berlangsung', () => {
    render(<StockEditor product={product} saving onSave={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' })).toBeDisabled();
  });

  it('menampilkan error saat Tandai Habis gagal di luar mode edit', async () => {
    const onSave = jest.fn().mockRejectedValue(new Error('jaringan'));
    render(<StockEditor product={product} saving={false} onSave={onSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Tandai habis Headphone Bluetooth' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Stok gagal diperbarui. Coba lagi.');
    expect(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' })).toBeInTheDocument();
  });

  it('tidak menampilkan Tandai Habis untuk produk yang sudah habis', () => {
    render(
      <StockEditor product={{ ...product, stock: 0, lowStock: false, outOfStock: true }} saving={false} onSave={jest.fn()} />,
    );

    expect(screen.queryByRole('button', { name: 'Tandai habis Headphone Bluetooth' })).not.toBeInTheDocument();
  });
});
