

import { render, screen } from '@testing-library/react';
import type { SellerOrderSummary } from '@/features/seller-orders/types';
import { SellerOrderRow } from './SellerOrderRow';

const order: SellerOrderSummary = {
  id: 'o1',
  orderNumber: 'ORD-20261209-3FA9X1',
  status: 'PENDING',
  totalItems: 2,
  totalAmount: 380000,
  createdAt: '2026-12-09T08:00:00.000Z',
  updatedAt: '2026-12-09T08:00:00.000Z',
};

describe('SellerOrderRow', () => {
  it('menautkan ke detail dan menampilkan total milik seller', () => {
    render(
      <ul>
        <SellerOrderRow order={order} />
      </ul>,
    );

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/seller/orders/o1');
    expect(screen.getByText('ORD-20261209-3FA9X1')).toHaveClass('font-mono');
    expect(screen.getByText('PENDING')).toBeInTheDocument();
    expect(screen.getByText('2 item')).toBeInTheDocument();
    expect(screen.getByText('Rp 380.000')).toBeInTheDocument();
  });
});
