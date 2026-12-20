

import { render, screen } from '@testing-library/react';
import { StockBadge } from './StockBadge';

describe('StockBadge', () => {
  it.each([
    [{ outOfStock: true, lowStock: false }, 'Stok habis', 'bg-danger'],
    [{ outOfStock: false, lowStock: true }, 'Stok menipis', 'bg-warning'],
    [{ outOfStock: false, lowStock: false }, 'Aman', 'bg-success'],
  ] as const)('menampilkan label dan warna dot dari flag server', (flags, label, toneClass) => {
    render(<StockBadge product={flags} />);

    const badge = screen.getByText(label);
    expect(badge).toHaveClass('text-ink-soft');
    expect(badge.querySelector('[aria-hidden="true"]')).toHaveClass(toneClass);
  });
});
