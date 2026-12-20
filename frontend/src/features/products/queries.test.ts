import { buildCatalogPath, buildSellerProductsPath } from './queries';

describe('path query katalog', () => {
  it('menyertakan seluruh filter dan mempertahankan inStock=false', () => {
    expect(
      buildCatalogPath({
        q: '  headphone  ',
        category: 'elektronik',
        minPrice: 1000,
        maxPrice: 1000000,
        inStock: false,
        sort: 'price_asc',
        page: 2,
        limit: 12,
      }),
    ).toBe(
      '/products?q=headphone&category=elektronik&minPrice=1000&maxPrice=1000000&inStock=false&sort=price_asc&page=2&limit=12',
    );
  });

  it('memakai default sort/page/limit dan membuang nilai kosong', () => {
    expect(buildCatalogPath({ q: '   ', category: '' })).toBe('/products?sort=newest&page=1&limit=12');
  });
});

describe('path produk seller', () => {
  it('meneruskan status aktif dan pagination', () => {
    expect(buildSellerProductsPath({ q: 'lampu', isActive: true, page: 3, limit: 10 })).toBe(
      '/seller/products?q=lampu&isActive=true&page=3&limit=10',
    );
  });
});
