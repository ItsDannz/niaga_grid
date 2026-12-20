import { buildSku, randomSuffix, slugify } from './product-identity.js';

describe('product identity helpers', () => {
  it('slugify menghasilkan kebab-case dan memangkas pemisah tepi', () => {
    expect(slugify('  Headphone Bluetooth Pro!  ')).toBe('headphone-bluetooth-pro');
    expect(slugify('Rak --- Serbaguna')).toBe('rak-serbaguna');
    expect(slugify('!!!')).toBe('');
  });

  it('buildSku memakai kode kategori, slug potong 8, dan 4 hex', () => {
    expect(buildSku('elektronik', 'headphone-bluetooth-pro')).toMatch(
      /^ELE-HEADPHON-[A-F0-9]{4}$/,
    );
    expect(buildSku('ab', '!!!')).toMatch(/^AB-PRODUK-[A-F0-9]{4}$/);
  });

  it('randomSuffix selalu 4 karakter hex huruf kecil', () => {
    expect(randomSuffix()).toMatch(/^[a-f0-9]{4}$/);
  });
});
