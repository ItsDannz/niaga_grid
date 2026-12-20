import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { RegisterDto } from './register.dto.js';

function validate(payload: Record<string, unknown>) {
  const dto = plainToInstance(RegisterDto, payload);
  return validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
}

function propertyErrors(errors: ReturnType<typeof validate>, property: string): string[] {
  const field = errors.find((error) => error.property === property);
  return field ? Object.values(field.constraints ?? {}) : [];
}

describe('RegisterDto', () => {
  const valid = {
    name: 'Budi Santoso',
    email: 'BUDI@Example.com',
    password: 'Password123',
    role: 'SELLER',
  };

  it('lolos untuk payload valid dan menormalkan name/email', () => {
    const dto = plainToInstance(RegisterDto, valid);
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.name).toBe('Budi Santoso');
    expect(dto.email).toBe('budi@example.com');
  });

  it('memangkas spasi pada name dan email', () => {
    const dto = plainToInstance(RegisterDto, {
      ...valid,
      name: '  Budi Santoso  ',
      email: '  BUDI@EXAMPLE.COM  ',
    });
    expect(dto.name).toBe('Budi Santoso');
    expect(dto.email).toBe('budi@example.com');
  });

  it('menolak name yang hilang', () => {
    const { name, ...rest } = valid;
    expect(propertyErrors(validate(rest), 'name').length).toBeGreaterThan(0);
  });

  it('menolak name lebih pendek dari 2 karakter', () => {
    expect(propertyErrors(validate({ ...valid, name: 'A' }), 'name').length).toBeGreaterThan(0);
  });

  it('menolak name lebih panjang dari 100 karakter', () => {
    expect(propertyErrors(validate({ ...valid, name: 'A'.repeat(101) }), 'name').length).toBeGreaterThan(0);
  });

  it('menolak email yang tidak valid', () => {
    expect(propertyErrors(validate({ ...valid, email: 'bukan-email' }), 'email').length).toBeGreaterThan(0);
  });

  it('menolak password tanpa huruf besar', () => {
    expect(propertyErrors(validate({ ...valid, password: 'password123' }), 'password').length).toBeGreaterThan(0);
  });

  it('menolak password tanpa huruf kecil', () => {
    expect(propertyErrors(validate({ ...valid, password: 'PASSWORD123' }), 'password').length).toBeGreaterThan(0);
  });

  it('menolak password tanpa angka', () => {
    expect(propertyErrors(validate({ ...valid, password: 'PasswordSatu' }), 'password').length).toBeGreaterThan(0);
  });

  it('menolak password lebih pendek dari 8 karakter', () => {
    expect(propertyErrors(validate({ ...valid, password: 'Ab1' }), 'password').length).toBeGreaterThan(0);
  });

  it('menolak password lebih panjang dari 72 karakter', () => {
    expect(propertyErrors(validate({ ...valid, password: 'Aa1' + 'x'.repeat(70) }), 'password').length).toBeGreaterThan(0);
  });

  it('menolak role di luar CUSTOMER/SELLER', () => {
    expect(propertyErrors(validate({ ...valid, role: 'ADMIN' }), 'role').length).toBeGreaterThan(0);
  });

  it('menolak properti yang tidak dikenal (forbidNonWhitelisted)', () => {
    const errors = validate({ ...valid, hacker: true });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.map((error) => error.property)).toContain('hacker');
  });
});
