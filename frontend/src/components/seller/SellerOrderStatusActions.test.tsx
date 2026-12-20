

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SellerOrderStatusActions } from './SellerOrderStatusActions';

describe('SellerOrderStatusActions', () => {
  afterEach(() => jest.restoreAllMocks());

  it('PENDING menampilkan hanya transisi valid', () => {
    render(<SellerOrderStatusActions status="PENDING" onSelect={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Proses Pesanan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Batalkan' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kirim' })).not.toBeInTheDocument();
  });

  it('SHIPPED hanya menampilkan Tandai Diterima', () => {
    render(<SellerOrderStatusActions status="SHIPPED" onSelect={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Tandai Diterima' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Batalkan' })).not.toBeInTheDocument();
  });

  it('status final menampilkan keterangan tanpa tombol', () => {
    render(<SellerOrderStatusActions status="DELIVERED" onSelect={jest.fn()} />);

    expect(screen.getByText('Tidak ada aksi status untuk pesanan ini.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('mengirim target setelah konfirmasi disetujui', async () => {
    const onSelect = jest.fn();
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(<SellerOrderStatusActions status="PENDING" onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button', { name: 'Batalkan' }));

    expect(window.confirm).toHaveBeenCalledWith('Batalkan pesanan ini? Stok akan dikembalikan.');
    expect(onSelect).toHaveBeenCalledWith('CANCELLED');
  });

  it('tidak mengirim target saat konfirmasi dibatalkan', async () => {
    const onSelect = jest.fn();
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    render(<SellerOrderStatusActions status="PENDING" onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button', { name: 'Proses Pesanan' }));

    expect(onSelect).not.toHaveBeenCalled();
  });

  it('menonaktifkan semua tombol saat satu transisi sedang dikirim', () => {
    render(<SellerOrderStatusActions status="PENDING" pendingStatus="PROCESSING" onSelect={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Batalkan' })).toBeDisabled();
  });
});
