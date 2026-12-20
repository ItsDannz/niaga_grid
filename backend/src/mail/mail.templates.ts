export interface MailOrderItem {
  productName: string;
  qty: number;
  lineTotal: number;
}

export interface MailOrder {
  orderNumber: string;
  total: number;
  shippingName: string;
  items: MailOrderItem[];
}

export interface MailSellerOrder {
  orderNumber: string;
  customerName: string;
  items: MailOrderItem[];
}

export interface MailLowStockProduct {
  name: string;
  sku: string;
  stock: number;
}

export interface MailWeeklySummary {
  sellerName: string;
  periodLabel: string;
  revenue: number;
  orderCount: number;
  topProducts: Array<{ name: string; qty: number; revenue: number }>;
  lowStock: Array<{ name: string; sku: string; stock: number }>;
}

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`;
}

function itemRows(items: MailOrderItem[]): string {
  return items
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.productName)}</td><td>${item.qty}</td><td>${formatRupiah(item.lineTotal)}</td></tr>`,
    )
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="id">
  <body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5">
    <h2>${escapeHtml(title)}</h2>
    ${body}
    <p style="color: #6b7280; font-size: 12px">Email otomatis dari NiagaGrid.</p>
  </body>
</html>`;
}

export function orderConfirmationTemplate(order: MailOrder): string {
  return layout(
    `Pesanan ${order.orderNumber} diterima`,
    `<p>Halo ${escapeHtml(order.shippingName)}, pesanan Anda sudah kami terima dan sedang menunggu diproses.</p>
     <table cellpadding="6" cellspacing="0" border="1" style="border-collapse: collapse">
       <thead><tr><th>Produk</th><th>Qty</th><th>Subtotal</th></tr></thead>
       <tbody>${itemRows(order.items)}</tbody>
     </table>
     <p><strong>Total: ${formatRupiah(order.total)}</strong></p>`,
  );
}

export function orderCancellationTemplate(order: MailOrder): string {
  return layout(
    `Pesanan ${order.orderNumber} dibatalkan`,
    `<p>Halo ${escapeHtml(order.shippingName)}, pesanan Anda telah dibatalkan dan stok produk sudah dikembalikan.</p>
     <p>Nomor pesanan: <strong>${escapeHtml(order.orderNumber)}</strong></p>
     <p>Total: ${formatRupiah(order.total)}</p>`,
  );
}

export function orderStatusTemplate(order: MailOrder & { status: string }): string {
  return layout(
    `Status pesanan ${order.orderNumber}: ${order.status}`,
    `<p>Halo ${escapeHtml(order.shippingName)}, status pesanan Anda kini <strong>${escapeHtml(order.status)}</strong>.</p>
     <table cellpadding="6" cellspacing="0" border="1" style="border-collapse: collapse">
       <thead><tr><th>Produk</th><th>Qty</th><th>Subtotal</th></tr></thead>
       <tbody>${itemRows(order.items)}</tbody>
     </table>
     <p><strong>Total: ${formatRupiah(order.total)}</strong></p>`,
  );
}

export function sellerNewOrderTemplate(order: MailSellerOrder): string {
  return layout(
    `Pesanan baru ${order.orderNumber}`,
    `<p>Halo, ada pesanan baru dari ${escapeHtml(order.customerName)} yang memuat produk Anda.</p>
     <table cellpadding="6" cellspacing="0" border="1" style="border-collapse: collapse">
       <thead><tr><th>Produk</th><th>Qty</th><th>Subtotal</th></tr></thead>
       <tbody>${itemRows(order.items)}</tbody>
     </table>
     <p>Segera proses pesanan ini melalui halaman order seller.</p>`,
  );
}

export function weeklySalesSummaryTemplate(summary: MailWeeklySummary): string {
  const topRows =
    summary.topProducts.length > 0
      ? summary.topProducts
          .map(
            (product) =>
              `<tr><td>${escapeHtml(product.name)}</td><td>${product.qty}</td><td>${formatRupiah(product.revenue)}</td></tr>`,
          )
          .join('')
      : '<tr><td colspan="3">Belum ada penjualan pada periode ini.</td></tr>';
  const lowStockItems =
    summary.lowStock.length > 0
      ? `<ul>${summary.lowStock
          .map(
            (product) =>
              `<li>${escapeHtml(product.name)} (SKU ${escapeHtml(product.sku)}) — sisa ${product.stock}</li>`,
          )
          .join('')}</ul>`
      : '<p>Tidak ada produk berstok menipis.</p>';

  return layout(
    `Ringkasan Penjualan Mingguan — ${summary.periodLabel}`,
    `<p>Halo ${escapeHtml(summary.sellerName)}, berikut ringkasan penjualan toko Anda untuk periode ${escapeHtml(summary.periodLabel)}.</p>
     <p><strong>Total pendapatan: ${formatRupiah(summary.revenue)}</strong><br/>Jumlah pesanan: ${summary.orderCount}</p>
     <h3>Produk Terlaris</h3>
     <table cellpadding="6" cellspacing="0" border="1" style="border-collapse: collapse">
       <thead><tr><th>Produk</th><th>Terjual</th><th>Pendapatan</th></tr></thead>
       <tbody>${topRows}</tbody>
     </table>
     <h3>Stok Menipis</h3>
     ${lowStockItems}`,
  );
}

export function lowStockTemplate(product: MailLowStockProduct): string {
  return layout(
    `Stok menipis: ${product.name}`,
    `<p>Stok produk <strong>${escapeHtml(product.name)}</strong> (SKU ${escapeHtml(product.sku)}) tersisa <strong>${product.stock}</strong>.</p>
     <p>Segera lakukan restok agar pesanan customer tidak tertahan.</p>`,
  );
}
