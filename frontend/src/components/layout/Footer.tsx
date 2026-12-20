

import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { BrandMark } from './BrandMark';

interface FooterColumn {
  title: string;
  links: Array<{ href: string; label: string }>;
}

function customerColumns(): FooterColumn[] {
  return [
    {
      title: 'Pembeli',
      links: [
        { href: '/catalog', label: 'Katalog' },
        { href: '/cart', label: 'Keranjang' },
        { href: '/orders', label: 'Pesanan' },
        { href: '/wishlist', label: 'Favorit' },
        { href: '/vouchers', label: 'Voucher' },
      ],
    },
    {
      title: 'Akun',
      links: [
        { href: '/customer', label: 'Profil Pelanggan' },
        { href: '/chat', label: 'Pesan / Chat' },
      ],
    },
  ];
}

function sellerColumns(sellerId: string): FooterColumn[] {
  return [
    {
      title: 'Penjual',
      links: [
        { href: '/seller', label: 'Ruang Penjual' },
        { href: '/seller/dashboard', label: 'Dashboard Penjualan' },
        { href: '/seller/products', label: 'Kelola Produk' },
        { href: '/seller/orders', label: 'Pesanan Masuk' },
        { href: '/seller/inventory', label: 'Inventaris' },
      ],
    },
    {
      title: 'Akun',
      links: [
        { href: `/sellers/${encodeURIComponent(sellerId)}`, label: 'Lihat Toko Saya' },
        { href: '/chat', label: 'Pesan / Chat' },
      ],
    },
  ];
}

function guestColumns(): FooterColumn[] {
  return [
    {
      title: 'Jelajahi',
      links: [{ href: '/catalog', label: 'Katalog Produk' }],
    },
    {
      title: 'Akun',
      links: [
        { href: '/login', label: 'Masuk' },
        { href: '/register', label: 'Daftar Akun' },
      ],
    },
  ];
}

const footerFocus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-espresso-ink focus-visible:ring-offset-2 focus-visible:ring-offset-espresso';

export function Footer() {
  const { status, user } = useAuth();
  const columns =
    status === 'authenticated' && user?.role === 'CUSTOMER'
      ? customerColumns()
      : status === 'authenticated' && user?.role === 'SELLER'
        ? sellerColumns(user.id)
        : guestColumns();

  return (
    <footer className="px-2 pb-2">
      <div className="rounded-espresso bg-espresso text-espresso-ink">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-10 px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
            <div className="max-w-md space-y-3">
              <div className="flex items-center gap-2">
                <BrandMark className="size-7" />
                <p className="font-display text-2xl font-semibold tracking-tight">NiagaGrid</p>
              </div>
              <p className="text-sm leading-relaxed text-espresso-ink/70">
                Ruang kerja hangat untuk pembeli dan penjual: belanja dari banyak toko, kelola produk dan pesanan,
                serta berkomunikasi dalam satu tempat.
              </p>
            </div>
            <nav aria-label="Tautan footer" className="grid grid-cols-2 gap-8">
              {columns.map((column) => (
                <div key={column.title} className="space-y-3">
                  <p className="font-display text-sm font-semibold text-espresso-ink">{column.title}</p>
                  <ul className="space-y-2">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className={cn(
                            'inline-flex min-h-6 items-center rounded-control text-sm text-espresso-ink/70 motion-safe:transition-colors hover:text-espresso-ink',
                            footerFocus,
                          )}
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
          <div className="flex flex-col gap-1 border-t border-espresso-ink/10 pt-6 text-xs text-espresso-ink/60 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 NiagaGrid. Semua hak dilindungi.</p>
            <p>Belanja untuk pembeli, kelola toko untuk penjual, dalam satu tempat.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
