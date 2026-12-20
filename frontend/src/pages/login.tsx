import Head from 'next/head';
import Link from 'next/link';
import { GuestRoute } from '@/components/auth/guest-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/card';
import { focusRing } from '@/components/ui/styles';
import { LoginForm } from '@/features/auth/login-form';
import { cn } from '@/lib/cn';

export default function LoginPage() {
  return (
    <AppLayout variant="auth">
      <Head>
        <title>Masuk | NiagaGrid</title>
      </Head>
      <GuestRoute>
        <Card>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Masuk ke Akun Anda</h1>
          <p className="mt-2 text-sm text-ink-soft">Kelola pesanan atau toko Anda.</p>
          <LoginForm />
        </Card>
        <p className="mt-6 text-center text-sm text-ink-soft">
          Belum punya akun?{' '}
          <Link
            href="/register"
            className={cn('rounded-badge font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:text-ink-soft', focusRing)}
          >
            Daftar di sini
          </Link>
        </p>
      </GuestRoute>
    </AppLayout>
  );
}
