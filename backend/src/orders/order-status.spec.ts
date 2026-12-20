import { OrderStatus } from '../generated/prisma/client.js';
import { ALLOWED_TRANSITIONS, isAllowedTransition } from './order-status.js';

describe('order-status', () => {
  it('mengizinkan tepat transisi yang ada di matriks', () => {
    const allowed: [OrderStatus, OrderStatus][] = [
      [OrderStatus.PENDING, OrderStatus.PROCESSING],
      [OrderStatus.PENDING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING, OrderStatus.SHIPPED],
      [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED, OrderStatus.DELIVERED],
    ];
    for (const [from, to] of allowed) {
      expect(isAllowedTransition(from, to)).toBe(true);
    }
  });

  it.each([
    [OrderStatus.PENDING, OrderStatus.SHIPPED],
    [OrderStatus.PENDING, OrderStatus.DELIVERED],
    [OrderStatus.PROCESSING, OrderStatus.PENDING],
    [OrderStatus.SHIPPED, OrderStatus.PENDING],
    [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.DELIVERED, OrderStatus.PROCESSING],
    [OrderStatus.CANCELLED, OrderStatus.PENDING],
  ])('menolak transisi %s → %s', (from, to) => {
    expect(isAllowedTransition(from, to)).toBe(false);
  });

  it('DELIVERED dan CANCELLED bersifat terminal tanpa target', () => {
    expect(ALLOWED_TRANSITIONS.DELIVERED).toEqual([]);
    expect(ALLOWED_TRANSITIONS.CANCELLED).toEqual([]);
  });
});
