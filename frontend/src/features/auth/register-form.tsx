import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { RoleSelector } from '@/components/auth/role-selector';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { registerErrorMessage } from './messages';
import { registerSchema, type RegisterValues } from './schemas';

export function RegisterForm() {
  const { register: registerUser } = useAuth();
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'CUSTOMER', name: '', email: '', password: '' },
  });

  const onSubmit = async (values: RegisterValues) => {
    clearErrors('root');
    try {
      await registerUser(values);
      toast.success('Akun berhasil dibuat.');
    } catch (error) {
      const message = registerErrorMessage(error);
      if (error instanceof ApiError && error.statusCode === 409) {
        setError('email', { type: 'server', message: 'Email sudah terdaftar.' });
      }
      setError('root', { type: 'server', message });
      toast.error(message);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5 sm:mt-8 sm:space-y-6">
      {errors.root?.message ? <Alert>{errors.root.message}</Alert> : null}
      <Controller
        control={control}
        name="role"
        render={({ field }) => (
          <RoleSelector
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.role?.message}
          />
        )}
      />
      <FormField
        id="register-name"
        label="Nama Lengkap"
        autoComplete="name"
        placeholder="Nama lengkap Anda"
        required
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        id="register-email"
        label="Alamat Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="nama@contoh.com"
        required
        error={errors.email?.message}
        {...register('email')}
      />
      <FormField
        id="register-password"
        label="Kata Sandi"
        type="password"
        autoComplete="new-password"
        required
        hint="Min. 8 karakter, huruf besar, kecil, dan angka."
        error={errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" className="w-full" loading={isSubmitting}>
        Buat Akun
      </Button>
    </form>
  );
}
