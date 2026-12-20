import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { RoleBadge } from '@/components/auth/role-badge';
import { PasswordSettings, ProfileSettings } from '@/features/auth/account-settings';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useConversations } from '@/features/chat/queries';
import { useOrders } from '@/features/orders/queries';
import { useVouchers } from '@/features/vouchers/queries';
import { useWishlist } from '@/features/wishlist/queries';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';

function formatJoined(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function AccountSummary() {
  const orders = useOrders({ page: 1, limit: 1 });
  const wishlist = useWishlist();
  const vouchers = useVouchers();
  const conversations = useConversations();
  const availableVouchers = (vouchers.data?.vouchers ?? []).filter((voucher) => voucher.status === 'AVAILABLE').length;
  const unreadMessages = (conversations.data ?? []).reduce((sum, item) => sum + item.unreadCount, 0);

  const stats = [
    {
      label: 'Total Pesanan',
      value: orders.data ? String(orders.data.meta.total) : '…',
      href: '/orders',
      loading: orders.isPending,
    },
    {
      label: 'Produk Favorit',
      value: wishlist.data ? String(wishlist.data.data.length) : '…',
      href: '/wishlist',
      loading: wishlist.isPending,
    },
    {
      label: 'Voucher Tersedia',
      value: vouchers.data ? String(availableVouchers) : '…',
      href: '/vouchers',
      loading: vouchers.isPending,
    },
    {
      label: 'Pesan Belum Dibaca',
      value: conversations.data ? String(unreadMessages) : '…',
      href: '/chat',
      loading: conversations.isPending,
    },
  ];

  return (
    <section aria-label="Ringkasan akun">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-card bg-subtle p-4 motion-safe:transition-colors hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <p className="text-xs font-medium text-ink-muted">{stat.label}</p>
            {stat.loading ? (
              <Skeleton className="mt-2 h-8 w-16 rounded-badge" />
            ) : (
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-ink">{stat.value}</p>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

function LogoutCard() {
  const { logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
      toast.success('Anda telah keluar dari sesi.');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Keluar dari Akun</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Akhiri sesi Anda di perangkat ini. Anda perlu masuk kembali untuk mengakses keranjang dan pesanan.
        </p>
      </div>
      <Button variant="dangerSolid" loading={signingOut} onClick={() => void handleLogout()}>
        Keluar
      </Button>
    </Card>
  );
}

function CustomerAccountView() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-body text-sm font-medium text-ink-muted">Akun Saya</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            Profil &amp; Pengaturan Akun
          </h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Kelola informasi akun, keamanan kata sandi, dan lihat ringkasan aktivitas Anda di NiagaGrid.
          </p>
        </div>
        <Link href="/catalog" className={buttonClasses('secondary')}>
          Jelajahi Katalog
        </Link>
      </div>

      <Card className="flex flex-wrap items-center gap-4 sm:gap-5">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-subtle font-display text-xl font-semibold text-ink"
        >
          {user.name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || '?'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-display text-xl font-semibold tracking-tight text-ink">{user.name}</h2>
            <RoleBadge role={user.role} />
          </div>
          <p className="mt-0.5 truncate text-sm text-ink-soft">{user.email}</p>
          <p className="mt-1 text-xs text-ink-muted">
            Bergabung {formatJoined(user.createdAt)} · ID <span className="font-mono">{user.id}</span>
          </p>
        </div>
      </Card>

      <AccountSummary />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/cart" className={cn(buttonClasses('secondary'), 'w-full')}>
          Keranjang Belanja
        </Link>
        <Link href="/orders" className={cn(buttonClasses('secondary'), 'w-full')}>
          Riwayat Pesanan
        </Link>
        <Link href="/vouchers" className={cn(buttonClasses('secondary'), 'w-full')}>
          Voucher Saya
        </Link>
        <Link href="/wishlist" className={cn(buttonClasses('secondary'), 'w-full')}>
          Produk Favorit
        </Link>
        <Link href="/chat" className={cn(buttonClasses('secondary'), 'w-full')}>
          Pesan / Chat
        </Link>
        <Link href="/catalog" className={cn(buttonClasses('secondary'), 'w-full')}>
          Belanja Lagi
        </Link>
      </div>

      <ProfileSettings user={user} />
      <PasswordSettings />
      <LogoutCard />
    </div>
  );
}

export default function CustomerPage() {
  return (
    <AppLayout variant="workspace" width="form">
      <Head>
        <title>Profil &amp; Pengaturan Akun | NiagaGrid</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <CustomerAccountView />
      </ProtectedRoute>
    </AppLayout>
  );
}
