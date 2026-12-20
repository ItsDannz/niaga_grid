import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { authKeys } from './queries';
import type { UserPublic } from './types';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(100, 'Nama maksimal 100 karakter.'),
  email: z.string().trim().email('Format email tidak valid.').max(255, 'Email maksimal 255 karakter.'),
});
type ProfileValues = z.input<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi.'),
    newPassword: z
      .string()
      .min(8, 'Kata sandi minimal 8 karakter.')
      .max(72, 'Kata sandi maksimal 72 karakter.')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/, 'Min. 8 karakter, huruf besar, kecil, dan angka.'),
    confirmPassword: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi tidak sama.',
  });
type PasswordValues = z.input<typeof passwordSchema>;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function ProfileSettings({ user }: { user: UserPublic }) {
  const { updateUser } = useAuth();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  });

  const updateProfile = useMutation({
    mutationFn: (values: ProfileValues) =>
      apiFetch<UserPublic>('/auth/me', { method: 'PATCH', body: JSON.stringify(values) }),
    onSuccess: (updated) => {
      updateUser(updated);
      queryClient.setQueryData(authKeys.me, updated);
      void queryClient.invalidateQueries({ queryKey: authKeys.me });
      reset({ name: updated.name, email: updated.email });
      toast.success('Profil akun berhasil diperbarui.');
    },
  });

  const onSubmit = async (values: ProfileValues) => {
    try {
      await updateProfile.mutateAsync(values);
    } catch (error) {
      const message = errorMessage(error, 'Profil gagal diperbarui.');
      setError('root', { type: 'server', message });
      toast.error(message);
    }
  };

  return (
    <Card className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Profil Akun</h2>
        <p className="mt-1 text-sm text-ink-soft">Perbarui nama dan alamat email akun Anda.</p>
      </div>
      <form noValidate onSubmit={handleSubmit((values) => void onSubmit(values))} className="space-y-5">
        {errors.root?.message ? <Alert title="Profil gagal diperbarui">{errors.root.message}</Alert> : null}
        <FormField
          id="profile-name"
          label="Nama Lengkap"
          autoComplete="name"
          required
          disabled={isSubmitting}
          error={errors.name?.message}
          {...register('name')}
        />
        <FormField
          id="profile-email"
          label="Alamat Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          disabled={isSubmitting}
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" loading={isSubmitting} loadingLabel="Menyimpan...">
          Simpan Profil
        </Button>
      </form>
    </Card>
  );
}

export function PasswordSettings() {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const changePassword = useMutation({
    mutationFn: (values: PasswordValues) =>
      apiFetch<{ message: string }>('/auth/me/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
      }),
  });

  const onSubmit = async (values: PasswordValues) => {
    setServerError(null);
    try {
      await changePassword.mutateAsync(values);
      reset();
      toast.success('Kata sandi berhasil diperbarui.');
    } catch (error) {
      const message = errorMessage(error, 'Kata sandi gagal diperbarui.');
      setServerError(message);
      setError('root', { type: 'server', message });
      toast.error(message);
    }
  };

  return (
    <Card className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Ubah Kata Sandi</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Masukkan kata sandi saat ini lalu kata sandi baru. Sesi di perangkat lain akan dikeluarkan.
        </p>
      </div>
      <form noValidate onSubmit={handleSubmit((values) => void onSubmit(values))} className="space-y-5">
        {serverError ? <Alert title="Kata sandi gagal diperbarui">{serverError}</Alert> : null}
        <FormField
          id="current-password"
          label="Kata Sandi Saat Ini"
          type="password"
          autoComplete="current-password"
          required
          disabled={isSubmitting}
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="new-password"
            label="Kata Sandi Baru"
            type="password"
            autoComplete="new-password"
            required
            hint="Min. 8 karakter, huruf besar, kecil, dan angka."
            disabled={isSubmitting}
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <FormField
            id="confirm-password"
            label="Konfirmasi Kata Sandi Baru"
            type="password"
            autoComplete="new-password"
            required
            disabled={isSubmitting}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>
        <Button type="submit" loading={isSubmitting} loadingLabel="Memproses...">
          Perbarui Kata Sandi
        </Button>
      </form>
    </Card>
  );
}
