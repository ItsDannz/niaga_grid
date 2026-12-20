import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { focusRing } from '@/components/ui/styles';
import { formatRupiah } from '@/features/products/format';
import type { CatalogQuery, Category, ProductSort } from '@/features/products/types';
import { cn } from '@/lib/cn';

const SORT_OPTIONS: Array<{ value: ProductSort; label: string }> = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'price_asc', label: 'Harga terendah' },
  { value: 'price_desc', label: 'Harga tertinggi' },
  { value: 'popular', label: 'Terpopuler' },
];

interface CatalogFiltersProps {
  value: CatalogQuery;
  categories: Category[];
  categoriesLoading?: boolean;
  categoriesError?: boolean;
  disabled?: boolean;
  onPatch: (patch: Partial<CatalogQuery>) => void;
  onReset: () => void;
}

function parseNumber(value: string): number | undefined {
  if (value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function CatalogFilters({
  value,
  categories,
  categoriesLoading = false,
  categoriesError = false,
  disabled = false,
  onPatch,
  onReset,
}: CatalogFiltersProps) {
  const activeCategory = categories.find((category) => category.slug === value.category);
  const sortLabel = SORT_OPTIONS.find((option) => option.value === (value.sort ?? 'newest'))?.label;
  const chips: Array<{ key: string; label: string; clear: () => void }> = [];

  if (value.q) chips.push({ key: 'q', label: `Kata kunci: “${value.q}”`, clear: () => onPatch({ q: undefined }) });
  if (value.category) {
    chips.push({
      key: 'category',
      label: `Kategori: ${activeCategory?.name ?? value.category}`,
      clear: () => onPatch({ category: undefined }),
    });
  }
  if (value.minPrice !== undefined) {
    chips.push({
      key: 'minPrice',
      label: `Min ${formatRupiah(value.minPrice)}`,
      clear: () => onPatch({ minPrice: undefined }),
    });
  }
  if (value.maxPrice !== undefined) {
    chips.push({
      key: 'maxPrice',
      label: `Maks ${formatRupiah(value.maxPrice)}`,
      clear: () => onPatch({ maxPrice: undefined }),
    });
  }
  if (value.inStock) chips.push({ key: 'inStock', label: 'Hanya tersedia', clear: () => onPatch({ inStock: undefined }) });
  if (value.sort && value.sort !== 'newest') {
    chips.push({ key: 'sort', label: `Urutkan: ${sortLabel}`, clear: () => onPatch({ sort: 'newest' }) });
  }

  return (
    <section
      aria-labelledby="filter-katalog"
      className="space-y-4 rounded-card bg-sand p-4 text-ink sm:p-5"
    >
      <h2 id="filter-katalog" className="font-display text-lg font-semibold tracking-tight text-ink">
        Filter &amp; Pencarian
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem_8rem]">
        <div className="space-y-1.5">
          <Label htmlFor="catalog-q">Cari produk</Label>
          <Input
            id="catalog-q"
            type="search"
            placeholder="Nama atau deskripsi..."
            value={value.q ?? ''}
            disabled={disabled}
            onChange={(event) => onPatch({ q: event.target.value || undefined })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="catalog-category">Kategori</Label>
          <Select
            id="catalog-category"
            value={value.category ?? ''}
            disabled={disabled || categoriesLoading}
            onChange={(event) => onPatch({ category: event.target.value || undefined })}
          >
            <option value="">{categoriesLoading ? 'Memuat kategori...' : 'Semua kategori'}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </Select>
          {categoriesError ? <p className="text-xs font-medium text-danger">Kategori gagal dimuat.</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="catalog-min">Harga min (Rp)</Label>
          <Input
            id="catalog-min"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={value.minPrice ?? ''}
            disabled={disabled}
            onChange={(event) => onPatch({ minPrice: parseNumber(event.target.value) })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="catalog-max">Harga maks (Rp)</Label>
          <Input
            id="catalog-max"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="Tanpa batas"
            value={value.maxPrice ?? ''}
            disabled={disabled}
            onChange={(event) => onPatch({ maxPrice: parseNumber(event.target.value) })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex min-h-11 items-center gap-2 sm:min-h-10">
          <input
            id="catalog-instock"
            type="checkbox"
            className={cn('size-4 rounded border-field accent-brand', focusRing)}
            checked={Boolean(value.inStock)}
            disabled={disabled}
            onChange={(event) => onPatch({ inStock: event.target.checked ? true : undefined })}
          />
          <Label htmlFor="catalog-instock">Hanya tersedia</Label>
        </div>

        <div className="min-w-44 space-y-1.5">
          <Label htmlFor="catalog-sort">Urutkan</Label>
          <Select
            id="catalog-sort"
            value={value.sort ?? 'newest'}
            disabled={disabled}
            onChange={(event) => onPatch({ sort: event.target.value as ProductSort })}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        {chips.length > 0 ? (
          <Button variant="ghost" onClick={onReset} disabled={disabled} className="ml-auto">
            Reset filter
          </Button>
        ) : null}
      </div>

      {chips.length > 0 ? (
        <ul aria-label="Filter aktif" className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                onClick={chip.clear}
                disabled={disabled}
                className={cn(
                  'inline-flex min-h-8 items-center gap-1 rounded-badge border border-line bg-canvas px-2 text-xs font-medium text-ink-soft',
                  'enabled:hover:border-brand enabled:hover:text-ink disabled:opacity-60',
                  focusRing,
                )}
              >
                {chip.label}
                <span aria-hidden="true">×</span>
                <span className="sr-only"> (hapus filter)</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
