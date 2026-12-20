import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { RoleBadge } from '@/components/auth/role-badge';
import { Button, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/components/ui/styles';
import { workspacePathFor } from '@/features/auth/paths';
import { useConversations } from '@/features/chat/queries';
import { useWishlist } from '@/features/wishlist/queries';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const authenticated = status === 'authenticated' && Boolean(user);
  const wishlist = useWishlist(authenticated);
  const wishlistCount = wishlist.data?.data.length ?? 0;
  const wishlistActive = router.pathname === '/wishlist';
  const conversations = useConversations(authenticated);
  const unreadChatCount = (conversations.data ?? []).reduce((sum, conversation) => sum + conversation.unreadCount, 0);
  const chatActive = router.pathname === '/chat' || router.pathname.startsWith('/chat/');

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
      toast.success('Anda telah keluar dari sesi.');
    } finally {
      setSigningOut(false);
    }
  }

  const roleHref = user ? workspacePathFor(user.role) : null;
  const profileHref = user ? workspacePathFor(user.role) : '/login';
  const roleLabel = 'Ruang Penjual';
  const isSeller = user?.role === 'SELLER';
  const roleActive = roleHref !== null && router.pathname.startsWith(roleHref);
  const profileActive = user?.role === 'CUSTOMER' && router.pathname.startsWith('/customer');
  const homeActive = router.pathname === '/';
  const catalogActive = router.pathname === '/catalog' || router.pathname.startsWith('/products');
  const isCustomer = user?.role === 'CUSTOMER';
  const cartActive = router.pathname === '/cart' || router.pathname.startsWith('/checkout');
  const ordersActive = router.pathname === '/orders' || router.pathname.startsWith('/orders/');
  const vouchersActive = router.pathname === '/vouchers';

  const navLink = (active: boolean) =>
    cn(
      'relative inline-flex min-h-10 items-center gap-1 rounded-control px-3 font-display text-sm tracking-tight motion-safe:transition-colors',
      'hover:bg-subtle hover:text-ink',
      active
        ? 'font-semibold text-ink after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:bg-brand'
        : 'font-medium text-ink-muted',
      focusRing,
    );

  const iconAction = (active = false, activeColor = 'bg-subtle') =>
    cn(
      'relative inline-flex size-10 shrink-0 items-center justify-center rounded-full motion-safe:transition-colors hover:bg-subtle',
      active ? activeColor : 'text-ink',
      focusRing,
    );

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b bg-canvas motion-safe:transition-colors',
        scrolled ? 'border-line' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-6 sm:gap-4 sm:px-10 lg:px-14">
        <Link
          href="/"
          aria-label="NiagaGrid"
          className={cn(
            'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control font-display text-xl font-semibold tracking-tight text-ink',
            focusRing,
          )}
        >
          <BrandMark className="size-7 text-ink sm:size-6" />
          <span className="hidden sm:inline">
            Niaga
            <span className="relative inline-block">
              Grid
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-customer"
              />
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2 lg:justify-center"
        >
          <Link href="/" aria-current={homeActive ? 'page' : undefined} className={navLink(homeActive)}>
            Home
          </Link>

          <Link
            href="/catalog"
            aria-current={catalogActive ? 'page' : undefined}
            className={cn(
              navLink(catalogActive),

              isCustomer && 'hidden sm:inline-flex',
            )}
          >
            Katalog
          </Link>

          {isCustomer ? (
            <Link href="/cart" aria-label="Keranjang" aria-current={cartActive ? 'page' : undefined} className={navLink(cartActive)}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5 sm:hidden"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h6.7a2 2 0 0 0 2-1.6L20 7H6" />
                <circle cx="9.5" cy="19" r="1.2" />
                <circle cx="17" cy="19" r="1.2" />
              </svg>
              <span className="hidden sm:inline">Keranjang</span>
            </Link>
          ) : null}

          {isCustomer ? (
            <Link
              href="/vouchers"
              aria-current={vouchersActive ? 'page' : undefined}
              className={cn(navLink(vouchersActive), 'hidden sm:inline-flex')}
            >
              Voucher
            </Link>
          ) : null}

          {isCustomer ? (
            <Link href="/orders" aria-label="Pesanan" aria-current={ordersActive ? 'page' : undefined} className={navLink(ordersActive)}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5 sm:hidden"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
                <path d="M9 8h6M9 12h6" />
              </svg>
              <span className="hidden sm:inline">Pesanan</span>
            </Link>
          ) : null}

          {isSeller && roleHref ? (
            <Link
              href={roleHref}
              aria-current={roleActive ? 'page' : undefined}
              className={cn(navLink(roleActive), 'hidden sm:inline-flex')}
            >
              {roleLabel}
            </Link>
          ) : null}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-3">
            {authenticated ? (
              <Link
                href="/chat"
                aria-label={unreadChatCount > 0 ? `Pesan (${unreadChatCount} belum dibaca)` : 'Pesan'}
                aria-current={chatActive ? 'page' : undefined}
                className={iconAction(chatActive)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 5h16v11H9l-5 4V5Z" />
                  <path d="M8 9h8M8 12.5h5" />
                </svg>
                {unreadChatCount > 0 ? (
                  <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 font-body text-[11px] font-semibold tabular-nums text-espresso-ink">
                    {unreadChatCount > 99 ? '99+' : unreadChatCount}
                  </span>
                ) : null}
              </Link>
            ) : null}

            <Link
              href={authenticated ? '/wishlist' : '/login'}
              aria-label={wishlistCount > 0 ? `Favorit (${wishlistCount})` : 'Favorit'}
              aria-current={wishlistActive ? 'page' : undefined}
              className={iconAction(wishlistActive, 'bg-subtle text-danger')}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill={wishlistActive ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 20.5s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.2-7.5 10.2Z" />
              </svg>
              {wishlistCount > 0 ? (
                <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 font-body text-[11px] font-semibold tabular-nums text-espresso-ink">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              ) : null}
            </Link>

            <Link
              href={profileHref}
              aria-label="Profil"
              aria-current={profileActive ? 'page' : undefined}
              className={iconAction(profileActive)}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="3.5" />
                <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
              </svg>
            </Link>

            {status === 'loading' ? <Skeleton className="h-8 w-28 rounded-control" /> : null}

            {status === 'authenticated' && user ? (
              <>
                <div className="hidden min-w-0 items-center gap-2 sm:flex">
                  <div className="hidden min-w-0 md:grid">
                    <p className="max-w-[10rem] truncate font-display text-sm font-medium leading-tight tracking-tight text-ink">{user.name}</p>
                    <p className="max-w-[12rem] truncate text-xs leading-tight text-ink-muted" title={user.email}>
                      {user.email}
                    </p>
                  </div>
                  <RoleBadge role={user.role} className="md:self-start" />
                </div>
                {isSeller ? (
                  <Button variant="secondary" loading={signingOut} onClick={() => void handleLogout()}>
                    Keluar
                  </Button>
                ) : null}
              </>
            ) : null}

            {status === 'unauthenticated' || status === 'error' ? (
              <>
                <Link href="/login" className={buttonClasses('secondary')}>
                  Masuk
                </Link>
                <Link href="/register" className={buttonClasses('primary')}>
                  Daftar Akun
                </Link>
              </>
            ) : null}
        </div>
      </div>
    </header>
  );
}
