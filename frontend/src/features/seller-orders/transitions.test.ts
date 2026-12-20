import { confirmStatusMessage, statusActions } from './transitions';

describe('statusActions', () => {
  it('PENDING hanya menampilkan Proses Pesanan dan Batalkan', () => {
    expect(statusActions('PENDING').map((action) => action.target)).toEqual(['PROCESSING', 'CANCELLED']);
    expect(statusActions('PENDING').map((action) => action.label)).toEqual(['Proses Pesanan', 'Batalkan']);
  });

  it('PROCESSING hanya menampilkan Kirim dan Batalkan', () => {
    expect(statusActions('PROCESSING').map((action) => action.label)).toEqual(['Kirim', 'Batalkan']);
  });

  it('SHIPPED hanya menampilkan Tandai Diterima', () => {
    expect(statusActions('SHIPPED')).toEqual([
      { target: 'DELIVERED', label: 'Tandai Diterima', variant: 'primary' },
    ]);
  });

  it.each(['DELIVERED', 'CANCELLED'] as const)('status final %s tidak punya aksi', (status) => {
    expect(statusActions(status)).toEqual([]);
  });
});

describe('confirmStatusMessage', () => {
  it('memakai microcopy pembatalan yang menyebut pengembalian stok', () => {
    expect(confirmStatusMessage('CANCELLED')).toBe('Batalkan pesanan ini? Stok akan dikembalikan.');
  });

  it('menyebut email pembeli untuk transisi lain', () => {
    expect(confirmStatusMessage('PROCESSING')).toBe(
      'Ubah status pesanan menjadi PROCESSING? Email akan dikirim ke pembeli.',
    );
  });
});
