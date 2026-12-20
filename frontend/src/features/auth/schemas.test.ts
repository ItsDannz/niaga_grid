import { loginSchema, registerSchema } from './schemas';

const validRegister = {
  role: 'CUSTOMER',
  name: '  Budi Santoso  ',
  email: '  Budi@Contoh.com ',
  password: 'Password123',
};

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }): string | undefined {
  return result.success ? undefined : result.error?.issues[0]?.message;
}

describe('registerSchema', () => {
  it('menerima data valid dan menormalkan nama serta email', () => {
    expect(registerSchema.parse(validRegister)).toEqual({
      role: 'CUSTOMER',
      name: 'Budi Santoso',
      email: 'budi@contoh.com',
      password: 'Password123',
    });
  });

  it('menolak kata sandi yang tidak memuat huruf besar, huruf kecil, atau angka', () => {
    for (const password of ['password123', 'PASSWORD123', 'Passwordabc']) {
      const result = registerSchema.safeParse({ ...validRegister, password });
      expect(firstMessage(result)).toBe(
        'Kata sandi minimal 8 karakter serta wajib memuat huruf besar, huruf kecil, dan angka.',
      );
    }
  });

  it('menolak kata sandi kurang dari 8 karakter', () => {
    expect(firstMessage(registerSchema.safeParse({ ...validRegister, password: 'Aa1' }))).toBe(
      'Kata sandi minimal 8 karakter serta wajib memuat huruf besar, huruf kecil, dan angka.',
    );
  });

  it('menolak nama di bawah 2 atau di atas 100 karakter', () => {
    expect(firstMessage(registerSchema.safeParse({ ...validRegister, name: 'A' }))).toBe(
      'Nama lengkap minimal 2 karakter.',
    );
    expect(firstMessage(registerSchema.safeParse({ ...validRegister, name: 'a'.repeat(101) }))).toBe(
      'Nama lengkap maksimal 100 karakter.',
    );
  });

  it('menolak email yang tidak valid dan peran di luar CUSTOMER atau SELLER', () => {
    expect(firstMessage(registerSchema.safeParse({ ...validRegister, email: 'bukan-email' }))).toBe(
      'Format email tidak valid.',
    );
    expect(firstMessage(registerSchema.safeParse({ ...validRegister, role: 'ADMIN' }))).toBe('Pilih peran akun Anda.');
  });
});

describe('loginSchema', () => {
  it('menormalkan email dan menolak kata sandi kosong', () => {
    expect(loginSchema.parse({ email: ' BUDI@contoh.com ', password: 'x' })).toEqual({
      email: 'budi@contoh.com',
      password: 'x',
    });
    expect(firstMessage(loginSchema.safeParse({ email: 'budi@contoh.com', password: '' }))).toBe('Kata sandi wajib diisi.');
  });
});
