import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { LoadingPanel } from '@/components/ui/skeleton';

function CheckoutSuccessView() {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const orderNumber = typeof router.query.orderNumber === 'string' ? router.query.orderNumber : '';
  const orderId = typeof router.query.orderId === 'string' ? router.query.orderId : '';
  const orderHref = orderId ? `/orders/${orderId}` : '/orders';

  async function handleCopy() {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard tidak tersedia');
      await navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      toast.success('Nomor pesanan disalin.');
    } catch {
      toast.error('Nomor pesanan gagal disalin. Salin secara manual.');
    }
  }

  if (!router.isReady) return <LoadingPanel label="Memuat pesanan..." />;

  if (!orderNumber) {
    return (
      <Alert
        variant="info"
        title="Nomor pesanan tidak tersedia"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/orders" className={buttonClasses('primary')}>
              Lihat Riwayat Pesanan
            </Link>
            <Link href="/catalog" className={buttonClasses('secondary')}>
              Kembali ke Katalog
            </Link>
          </div>
        }
      >
        Buka riwayat pesanan untuk melihat seluruh pesanan yang pernah Anda buat.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Alert variant="success" title="Pesanan berhasil dibuat!">
        Kami juga mengirimkan email konfirmasi ke alamat email akun Anda.
      </Alert>

      <div className="rounded-card border border-line bg-surface p-6 motion-safe:transition-colors hover:border-brand">
        <p className="text-sm text-ink-soft">Nomor pesanan</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="select-all break-all font-mono text-lg font-semibold tabular-nums text-ink">{orderNumber}</p>
          <Button variant="secondary" onClick={() => void handleCopy()}>
            {copied ? 'Tersalin' : 'Salin'}
          </Button>
        </div>
        <p aria-live="polite" className="mt-2 text-xs text-ink-muted">
          {copied ? 'Nomor pesanan sudah disalin ke papan klip.' : 'Simpan nomor ini untuk melacak pesanan.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={orderHref} className={buttonClasses('primary')}>
          Lihat Pesanan
        </Link>
        <Link href="/catalog" className={buttonClasses('secondary')}>
          Kembali ke Katalog
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <AppLayout variant="workspace" width="form">
      <Head>
        <title>Pesanan Berhasil | NiagaGrid</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ProtectedRoute allowedRoles={['CUSTOMER']}>
        <CheckoutSuccessView />
      </ProtectedRoute>
    </AppLayout>
  );
}
