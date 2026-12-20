import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField, FormSelect, FormTextarea } from '@/components/ui/form-field';
import { Label } from '@/components/ui/label';
import { focusRing } from '@/components/ui/styles';
import type { Category } from '@/features/products/types';
import { cn } from '@/lib/cn';
import { productFormSchema, type ProductFormOutput, type ProductFormValues } from '@/features/products/schemas';

interface ProductFormProps {
  mode: 'create' | 'edit';
  categories: Category[];
  categoriesLoading?: boolean;
  categoriesError?: boolean;
  defaultValues?: Partial<ProductFormValues>;
  pending?: boolean;
  serverError?: string | null;
  onSubmit: (values: ProductFormOutput) => void;
}

const EMPTY_VALUES = {
  name: '',
  description: '',
  price: '',
  stock: '',
  categoryId: '',
  isActive: true,
} satisfies ProductFormValues;

export function ProductForm({
  mode,
  categories,
  categoriesLoading = false,
  categoriesError = false,
  defaultValues,
  pending = false,
  serverError,
  onSubmit,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues, unknown, ProductFormOutput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: { ...EMPTY_VALUES, ...defaultValues },
  });

  const busy = pending || isSubmitting;

  return (
    <form noValidate aria-busy={busy} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {serverError ? <Alert title="Produk gagal disimpan">{serverError}</Alert> : null}

      <FormField
        id="product-name"
        label="Nama Produk"
        required
        placeholder="Contoh: Headphone Bluetooth Pro"
        disabled={busy}
        error={errors.name?.message}
        {...register('name')}
      />

      <FormTextarea
        id="product-description"
        label="Deskripsi"
        required
        rows={5}
        placeholder="Jelaskan bahan, ukuran, dan keunggulan produk."
        disabled={busy}
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="product-price"
          label="Harga (Rp)"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          required
          placeholder="150000"
          hint="Tulis angka utuh tanpa titik atau koma."
          disabled={busy}
          error={errors.price?.message}
          {...register('price')}
        />
        <FormField
          id="product-stock"
          label="Stok"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          required
          placeholder="10"
          disabled={busy}
          error={errors.stock?.message}
          {...register('stock')}
        />
      </div>

      <FormSelect
        id="product-category"
        label="Kategori"
        required
        disabled={busy || categoriesLoading}
        error={errors.categoryId?.message}
        {...register('categoryId')}
      >
        <option value="">{categoriesLoading ? 'Memuat kategori...' : 'Pilih kategori'}</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </FormSelect>
      {categoriesError ? <p className="text-xs font-medium text-danger">Kategori gagal dimuat. Muat ulang halaman.</p> : null}

      {mode === 'edit' ? (
        <div className="flex items-start gap-2 rounded-card border border-line bg-subtle p-3">
          <input
            id="product-active"
            type="checkbox"
            disabled={busy}
            className={cn('mt-0.5 size-4 rounded border-field accent-brand', focusRing)}
            {...register('isActive')}
          />
          <div>
            <Label htmlFor="product-active">Tampilkan produk di katalog</Label>
            <p className="mt-0.5 text-xs text-ink-soft">
              Nonaktifkan untuk menyembunyikan produk tanpa menghapusnya.
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button type="submit" loading={busy} loadingLabel="Menyimpan..." className="w-full sm:w-auto">
          {mode === 'create' ? 'Simpan Produk' : 'Simpan Perubahan'}
        </Button>
      </div>
    </form>
  );
}
