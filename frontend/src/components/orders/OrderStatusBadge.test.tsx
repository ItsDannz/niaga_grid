

import { render, screen } from '@testing-library/react';
import type { OrderStatus } from '@/features/orders/types';
import { OrderStatusBadge } from './OrderStatusBadge';

describe('OrderStatusBadge', () => {
  it.each<[OrderStatus, string]>([
    ['PENDING', 'bg-warning'],
    ['PROCESSING', 'bg-customer'],
    ['SHIPPED', 'bg-status-indigo'],
    ['DELIVERED', 'bg-success'],
    ['CANCELLED', 'bg-status-neutral'],
  ])('memetakan status %s ke token warna dot yang benar', (status, toneClass) => {
    render(<OrderStatusBadge status={status} />);

    const badge = screen.getByText(status);
    expect(badge).toHaveClass('text-ink-soft');
    expect(badge.querySelector('[aria-hidden="true"]')).toHaveClass(toneClass);
  });
});
