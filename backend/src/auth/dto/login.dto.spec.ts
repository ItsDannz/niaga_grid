import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { LoginDto } from './login.dto.js';

function validate(payload: Record<string, unknown>) {
  const dto = plainToInstance(LoginDto, payload);
  return validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
}

describe('LoginDto', () => {
  it('lolos untuk payload valid dan menormalkan email ke huruf kecil', () => {
    const dto = plainToInstance(LoginDto, { email: '  BUDI@Example.COM ', password: 'Password123' });
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.email).toBe('budi@example.com');
  });

  it('menolak email yang tidak valid', () => {
    const errors = validate({ email: 'bukan-email', password: 'Password123' });
    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });

  it('menolak password yang hilang atau kosong', () => {
    expect(validate({ email: 'budi@example.com' }).some((error) => error.property === 'password')).toBe(true);
    expect(
      validate({ email: 'budi@example.com', password: '' }).some((error) => error.property === 'password'),
    ).toBe(true);
  });
});
