import { useState, type FormEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRupiah } from '@/features/products/format';
import {
  useClaimDailyVoucher,
  useRedeemVoucher,
  useVouchers,
  type UserVoucher,
  type UserVoucherStatus,
} from '@/features/vouchers/queries';
import { cn } from '@/lib/cn';

const STATUS_LABELS: Record<UserVoucherStatus, string> = {
  AVAILABLE: 'Tersedia',
  USED: 'Sudah dipakai',
  EXPIRED: 'Kedaluwarsa',
};

const STATUS_CLASSES: Record<UserVoucherStatus, string> = {
  AVAILABLE: 'bg-success/10 text-ink',
  USED: 'bg-subtle text-ink-soft',
  EXPIRED: 'bg-danger/10 text-ink-soft',
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function VoucherCard({ voucher }: { voucher: UserVoucher }) {
  return (
    <li className="relative flex overflow-hidden rounded-card border border-line bg-surface">
      <span
        aria-hidden="true"
        className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-canvas"
      />
      <span
        aria-hidden="true"
        className="absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-canvas"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-3.5 pl-5 pr-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-badge px-2 py-0.5 text-[11px] font-medium',
              STATUS_CLASSES[voucher.status],
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                voucher.status === 'AVAILABLE'
                  ? 'bg-success'
                  : voucher.status === 'EXPIRED'
                    ? 'bg-danger'
                    : 'bg-status-neutral',
              )}
            />
            {STATUS_LABELS[voucher.status]}
          </span>
          <span className="truncate rounded-badge bg-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
            {voucher.code}
          </span>
        </div>
        <h3 className="truncate font-display text-base font-semibold tracking-tight text-ink">{voucher.title}</h3>
        {voucher.description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-ink-soft">{voucher.description}</p>
        ) : null}
        <p className="mt-auto text-[11px] text-ink-muted">
          Berlaku s.d. <span className="tabular-nums text-ink-soft">{formatDate(voucher.expiresAt)}</span>
        </p>
      </div>

      <div className="relative flex w-24 shrink-0 flex-col items-center justify-center gap-0.5 border-l border-dashed border-line px-2 text-center">
        <span className="text-[10px] font-medium leading-tight tracking-wide text-ink-muted">
          {voucher.scope === 'PRODUCT' ? 'Diskon barang' : 'Potongan ongkir'}
        </span>
        <span className="font-body text-base font-semibold tabular-nums leading-tight text-ink">
          {formatRupiah(voucher.discountAmount)}
        </span>
      </div>
    </li>
  );
}

function VouchersView() {
  const vouchers = useVouchers();
  const claimDaily = useClaimDailyVoucher();
  const redeem = useRedeemVoucher();
  const [code, setCode] = useState('');
  const [redeemError, setRedeemError] = useState<string | null>(null);

  async function handleClaimDaily() {
    try {
      await claimDaily.mutateAsync();
      toast.success('Kupon gratis ongkir hari ini berhasil diklaim.');
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : 'Kupon harian gagal diklaim.';
      toast.error(message);
    }
  }

  async function handleRedeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setRedeemError('Masukkan kode voucher terlebih dahulu.');
      return;
    }
    setRedeemError(null);
    try {
      await redeem.mutateAsync(trimmed);
      toast.success('Kode voucher berhasil ditukar.');
      setCode('');
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : 'Kode voucher gagal ditukar.';
      setRedeemError(message);
      toast.error(message);
    }
  }

  const daily = vouchers.data?.daily;
  const owned = vouchers.data?.vouchers ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-body text-sm font-medium text-ink-muted">Kupon &amp; Voucher</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            Voucher Ongkir Saya
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft sm:text-base">
            Klaim kupon gratis ongkir harian atau tukar kode voucher, lalu pilih kupon saat checkout untuk memotong
            ongkos kirim atau harga barang.
          </p>
        </div>
        <Link href="/cart" className={buttonClasses('secondary')}>
          Ke Keranjang
        </Link>
      </div>

      {vouchers.isPending ? (
        <div role="status" aria-busy="true" className="space-y-4">
          <span className="sr-only">Memuat voucher...</span>
          <Skeleton className="h-44 w-full rounded-hero" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-56 w-full rounded-card" />
            <Skeleton className="h-56 w-full rounded-card" />
          </div>
        </div>
      ) : null}

      {vouchers.isError ? (
        <Alert
          title="Voucher tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void vouchers.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          Periksa koneksi internet Anda, lalu coba lagi.
        </Alert>
      ) : null}

      {vouchers.data ? (
        <>
          {daily ? (
            <section
              aria-labelledby="daily-voucher-title"
              className="relative flex flex-col overflow-hidden rounded-card border border-line bg-surface sm:flex-row"
            >
              <span
                aria-hidden="true"
                className="absolute -left-2 top-1/2 hidden size-4 -translate-y-1/2 rounded-full bg-canvas sm:block"
              />
              <span
                aria-hidden="true"
                className="absolute -right-2 top-1/2 hidden size-4 -translate-y-1/2 rounded-full bg-canvas sm:block"
              />

              <div className="flex min-w-0 flex-1 flex-col gap-2 p-5 sm:py-5 sm:pl-7 sm:pr-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-badge bg-subtle px-2.5 py-0.5 font-body text-[11px] font-medium text-ink">
                    Kupon Harian · 1× sehari
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">{daily.code}</span>
                </div>
                <h2
                  id="daily-voucher-title"
                  className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl"
                >
                  {daily.title}
                </h2>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink-soft sm:text-sm">
                  {daily.description ??
                    'Potongan ongkos kirim hingga Rp15.000. Klaim satu kali setiap hari; berlaku sampai akhir hari ini.'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  Berlaku s.d. <span className="tabular-nums text-ink-soft">{formatDate(daily.expiresAt)}</span>
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <Button
                    loading={claimDaily.isPending}
                    disabled={daily.claimedToday}
                    onClick={() => void handleClaimDaily()}
                  >
                    {daily.claimedToday ? 'Sudah Diklaim Hari Ini' : 'Klaim Kupon Hari Ini'}
                  </Button>
                  <p className="text-[11px] text-ink-muted">
                    {daily.claimedToday ? 'Kembali lagi besok untuk klaim berikutnya.' : 'Gratis, tanpa biaya.'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-dashed border-line bg-subtle px-5 py-4 text-left sm:w-36 sm:flex-col sm:justify-center sm:border-l sm:border-t-0 sm:px-3 sm:text-center">
                <span className="text-[10px] font-medium tracking-wide text-ink-muted">
                  {daily.scope === 'PRODUCT' ? 'Diskon barang s.d.' : 'Potongan ongkir s.d.'}
                </span>
                <span className="font-body text-xl font-semibold tabular-nums leading-tight text-ink">
                  {formatRupiah(daily.discountAmount)}
                </span>
              </div>
            </section>
          ) : null}

          <Card className="space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Tukar Kode Voucher</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Punya kode redeem? Masukkan di sini untuk mendapatkan kupon potongan ongkir atau diskon barang. Contoh
                kode demo: <span className="font-mono text-xs text-ink">ONGKIR5K</span>,{' '}
                <span className="font-mono text-xs text-ink">ONGKIR10K</span>,{' '}
                <span className="font-mono text-xs text-ink">BARANG10K</span>, atau{' '}
                <span className="font-mono text-xs text-ink">BARANG20K</span>.
              </p>
            </div>
            <form onSubmit={(event) => void handleRedeem(event)} className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <label htmlFor="voucher-code" className="sr-only">
                  Kode voucher
                </label>
                <input
                  id="voucher-code"
                  type="text"
                  value={code}
                  maxLength={50}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="Masukkan kode, mis. ONGKIR10K"
                  className="h-10 w-full rounded-control border border-field bg-canvas px-4 font-mono text-sm uppercase text-ink placeholder:font-body placeholder:normal-case placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                />
              </div>
              <Button type="submit" loading={redeem.isPending}>
                Tukar Kode
              </Button>
            </form>
            {redeemError ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {redeemError}
              </p>
            ) : null}
          </Card>

          <section aria-labelledby="owned-vouchers-title" className="space-y-4">
            <div>
              <p className="font-body text-sm font-medium text-ink-muted">Dimiliki ({owned.length})</p>
              <h2 id="owned-vouchers-title" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Kupon Saya
              </h2>
            </div>
            {owned.length === 0 ? (
              <div className="rounded-card border border-dashed border-line bg-subtle p-8 text-center text-sm text-ink-soft">
                Belum ada kupon yang dimiliki. Klaim kupon harian atau tukar kode voucher di atas.
              </div>
            ) : (
              <ul role="list" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {owned.map((voucher) => (
                  <VoucherCard key={voucher.id} voucher={voucher} />
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

export default function VouchersPage() {
  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Voucher Ongkir | NiagaGrid</title>
        <meta name="description" content="Klaim kupon gratis ongkir harian dan tukar kode voucher di NiagaGrid." />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <VouchersView />
      </ProtectedRoute>
    </AppLayout>
  );
}
