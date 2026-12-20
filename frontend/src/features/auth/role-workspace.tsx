import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { SellerAvatar } from '@/components/sellers/SellerAvatar';
import { WeeklyReportButton } from '@/components/seller/WeeklyReportButton';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField, FormTextarea } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useSellerProfile,
  useUpdateSellerProfile,
  useUploadSellerAvatar,
  type SellerProfile,
} from '@/features/seller-profile/queries';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_MB } from '@/features/products/messages';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { PasswordSettings, ProfileSettings } from './account-settings';
import type { Role } from './types';

export function RoleWorkspace({ role }: { role: Role }) {
  const { user, logout } = useAuth();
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
    <div className="space-y-6">
      <div>
        <p className={cn('font-display text-xs font-medium tracking-tight', role === 'SELLER' ? 'text-seller' : 'text-customer')}>
          {role === 'SELLER' ? 'Area Penjual' : 'Area Pelanggan'}
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
          {role === 'SELLER' ? 'Ruang Kerja Penjual' : 'Ruang Kerja Pelanggan'}
        </h1>
      </div>

      <Card>
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Modul Operasional</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {role === 'SELLER'
            ? 'Kelola produk, pesanan masuk, dan stok Anda dari ruang penjual.'
            : 'Katalog produk sudah tersedia untuk dijelajahi.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/catalog" className={buttonClasses('secondary')}>
            Lihat Katalog
          </Link>
          <Link href="/chat" className={buttonClasses('secondary')}>
            Pesan / Chat
          </Link>
          {role === 'SELLER' ? (
            <>
              <Link href="/seller/dashboard" className={buttonClasses('primary')}>
                Dashboard Penjualan
              </Link>
              <Link href="/seller/products" className={buttonClasses('secondary')}>
                Kelola Produk
              </Link>
              <Link href="/seller/orders" className={buttonClasses('secondary')}>
                Pesanan Masuk
              </Link>
              <Link href="/seller/inventory" className={buttonClasses('secondary')}>
                Inventaris
              </Link>
              <WeeklyReportButton />
            </>
          ) : (
            <>
              <Link href="/cart" className={buttonClasses('primary')}>
                Keranjang
              </Link>
              <Link href="/orders" className={buttonClasses('secondary')}>
                Pesanan Saya
              </Link>
              <Link href="/vouchers" className={buttonClasses('secondary')}>
                Voucher Saya
              </Link>
            </>
          )}
        </div>
      </Card>

      {role === 'SELLER' ? (
        <>
          <SellerStoreCard />
          {user ? (
            <>
              <ProfileSettings user={user} />
              <PasswordSettings />
            </>
          ) : null}
        </>
      ) : null}

      {role === 'CUSTOMER' ? (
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
      ) : null}
    </div>
  );
}

function SellerStoreCard() {
  const profile = useSellerProfile();

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Alamat Toko</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Alamat asal pengiriman dipakai untuk mengestimasi lama pengiriman ke kota pembeli (kota sama 1–2 hari, provinsi
          sama 2–4 hari, luar provinsi 4–7 hari).
        </p>
      </div>
      {profile.data ? (
        <>
          <SellerAvatarUpload profile={profile.data} />
          <SellerStoreForm profile={profile.data} />
        </>
      ) : profile.isError ? (
        <QueryError onRetry={() => void profile.refetch()} />
      ) : (
        <ContentSkeleton label="Memuat alamat toko..." />
      )}
    </Card>
  );
}

function SellerAvatarUpload({ profile }: { profile: SellerProfile }) {
  const upload = useUploadSellerAvatar();
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      await upload.mutateAsync(file);
      toast.success('Foto profil toko berhasil diperbarui.');
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : 'Foto profil gagal diunggah.';
      toast.error(message);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-surface p-4">
      <SellerAvatar name={profile.name} avatar={profile.avatar} className="size-16 text-xl" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-medium tracking-tight text-ink">Foto Profil Toko</p>
        <p className="mt-1 text-xs text-ink-soft">
          Format JPEG, PNG, atau WebP. Maksimal {MAX_IMAGE_MB} MB. Tampil di samping nama toko Anda.
        </p>
      </div>
      <Button variant="secondary" loading={upload.isPending} onClick={() => inputRef.current?.click()}>
        {profile.avatar ? 'Ganti Foto' : 'Unggah Foto'}
      </Button>
      <input
        ref={inputRef}
        id="seller-avatar"
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={(event) => void handleChange(event)}
      />
    </div>
  );
}

function SellerStoreForm({ profile }: { profile: SellerProfile }) {
  const updateProfile = useUpdateSellerProfile();
  const [storeAddress, setStoreAddress] = useState(profile.storeAddress ?? '');
  const [storeDescription, setStoreDescription] = useState(profile.storeDescription ?? '');
  const [storeCity, setStoreCity] = useState(profile.storeCity ?? '');
  const [storeProvince, setStoreProvince] = useState(profile.storeProvince ?? '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await updateProfile.mutateAsync({ storeAddress, storeDescription, storeCity, storeProvince });
      toast.success('Alamat toko berhasil disimpan.');
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : 'Alamat toko gagal disimpan.';
      toast.error(message);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <FormTextarea
        id="seller-store-description"
        label="Deskripsi Toko"
        rows={3}
        maxLength={500}
        placeholder="Ceritakan singkat tentang toko dan produk yang Anda jual."
        value={storeDescription}
        onChange={(event) => setStoreDescription(event.target.value)}
      />
      <FormTextarea
        id="seller-store-address"
        label="Alamat Toko"
        rows={2}
        placeholder="Nama jalan, nomor, kelurahan, kecamatan"
        value={storeAddress}
        onChange={(event) => setStoreAddress(event.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="seller-store-city"
          label="Kota"
          placeholder="Contoh: Surabaya"
          value={storeCity}
          onChange={(event) => setStoreCity(event.target.value)}
        />
        <FormField
          id="seller-store-province"
          label="Provinsi"
          placeholder="Contoh: Jawa Timur"
          value={storeProvince}
          onChange={(event) => setStoreProvince(event.target.value)}
        />
      </div>
      <Button type="submit" loading={updateProfile.isPending}>
        Simpan Alamat Toko
      </Button>
    </form>
  );
}

function ContentSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-4 w-2/3 rounded-badge" />
      <Skeleton className="h-4 w-1/2 rounded-badge" />
      <Skeleton className="h-4 w-3/4 rounded-badge" />
    </div>
  );
}

function QueryError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert
      title="Data belum dapat dimuat"
      action={
        <Button variant="secondary" onClick={onRetry}>
          Coba Lagi
        </Button>
      }
    >
      Periksa koneksi internet Anda, lalu coba lagi.
    </Alert>
  );
}
