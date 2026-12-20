import Head from 'next/head';
import Link from 'next/link';
import { GuestRoute } from '@/components/auth/guest-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/card';
import { focusRing } from '@/components/ui/styles';
import { RegisterForm } from '@/features/auth/register-form';
import { cn } from '@/lib/cn';

export default function RegisterPage() {
  return (
    <AppLayout variant="auth" width="register">
      <Head>
        <title>Buat Akun | NiagaGrid</title>
      </Head>
      <GuestRoute>
        <Card>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Buat Akun Baru</h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">Pilih peran akun Anda sejak awal.</p>
          <RegisterForm />
        </Card>
        <p className="mt-6 text-center text-sm text-ink-soft">
          Sudah punya akun?{' '}
          <Link
            href="/login"
            className={cn('rounded-badge font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:text-ink-soft', focusRing)}
          >
            Masuk di sini
          </Link>
        </p>
      </GuestRoute>
    </AppLayout>
  );
}
