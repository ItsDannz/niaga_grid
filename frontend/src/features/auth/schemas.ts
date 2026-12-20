import { z } from 'zod';

export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;
export const PASSWORD_RULE_MESSAGE = 'Kata sandi minimal 8 karakter serta wajib memuat huruf besar, huruf kecil, dan angka.';

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Alamat email wajib diisi.')
  .max(255, 'Alamat email maksimal 255 karakter.')
  .pipe(z.email({ error: 'Format email tidak valid.' }));

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

export const registerSchema = z.object({
  role: z.enum(['CUSTOMER', 'SELLER'], { error: 'Pilih peran akun Anda.' }),
  name: z
    .string()
    .trim()
    .min(1, 'Nama lengkap wajib diisi.')
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(100, 'Nama lengkap maksimal 100 karakter.'),
  email: emailField,
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi.')
    .min(8, PASSWORD_RULE_MESSAGE)
    .max(72, 'Kata sandi maksimal 72 karakter.')
    .regex(PASSWORD_PATTERN, PASSWORD_RULE_MESSAGE),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
