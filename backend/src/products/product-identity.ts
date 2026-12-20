import { randomBytes } from 'node:crypto';

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function randomSuffix(): string {
  return randomBytes(2).toString('hex');
}

export function buildSku(categorySlug: string, productSlug: string): string {
  const categoryCode =
    categorySlug.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase() || 'PRD';
  const slugPart = productSlug.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8) || 'PRODUK';
  const hex = randomBytes(2).toString('hex').toUpperCase();
  return `${categoryCode}-${slugPart}-${hex}`;
}
