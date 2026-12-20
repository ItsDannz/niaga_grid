export function formatRupiah(value: number): string {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

export function uploadUrl(path: string): string {
  return `/api/uploads/${encodeURIComponent(path)}`;
}

export function stockTone(stock: number): 'danger' | 'warning' | 'success' {
  if (stock <= 0) return 'danger';
  if (stock < 10) return 'warning';
  return 'success';
}

export function stockLabel(stock: number): string {
  if (stock <= 0) return 'Stok habis';
  if (stock < 10) return `Stok tersisa ${stock}`;
  return `Stok ${stock}`;
}
