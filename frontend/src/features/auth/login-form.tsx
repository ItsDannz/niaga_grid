import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { useAuth } from '@/lib/auth';
import { loginErrorMessage } from './messages';
import { loginSchema, type LoginValues } from './schemas';

export function LoginForm() {
  const { login } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginValues) => {
    clearErrors('root');
    try {
      const user = await login(values);
      toast.success(`Berhasil masuk sebagai ${user.name}.`);
    } catch (error) {
      const message = loginErrorMessage(error);
      setError('root', { type: 'server', message });
      toast.error(message);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
      {errors.root?.message ? <Alert>{errors.root.message}</Alert> : null}
      <FormField
        id="login-email"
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
        id="login-password"
        label="Kata Sandi"
        type="password"
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" className="w-full" loading={isSubmitting}>
        Masuk Sekarang
      </Button>
    </form>
  );
}
