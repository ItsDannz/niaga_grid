import { generateOrderNumber } from './order-number.js';

describe('generateOrderNumber', () => {
  it('memakai tanggal UTC dan suffix 6 karakter 0-9A-Z', () => {
    const value = generateOrderNumber(new Date('2026-12-09T23:30:00.000Z'));
    expect(value).toMatch(/^ORD-20261209-[0-9A-Z]{6}$/);
  });

  it('menghasilkan suffix acak yang berbeda antar pemanggilan', () => {
    const values = new Set(Array.from({ length: 20 }, () => generateOrderNumber()));
    expect(values.size).toBeGreaterThan(1);
  });
});
