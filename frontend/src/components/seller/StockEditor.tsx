import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { inventoryErrorMessage } from '@/features/inventory/messages';
import { updateStockSchema } from '@/features/inventory/schemas';
import type { InventoryProduct } from '@/features/inventory/types';

interface StockEditorProps {
  product: InventoryProduct;
  saving: boolean;
  onSave: (stock: number) => Promise<unknown>;
}

export function StockEditor({ product, saving, onSave }: StockEditorProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(product.stock));
  const [error, setError] = useState<string | null>(null);
  const inputId = `stock-${product.id}`;
  const errorId = `${inputId}-error`;

  function startEditing() {
    setValue(String(product.stock));
    setError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setValue(String(product.stock));
    setError(null);
    setEditing(false);
  }

  async function persist(stock: number) {
    setError(null);
    try {
      await onSave(stock);
      setEditing(false);
    } catch (submitError) {
      setError(inventoryErrorMessage(submitError));
    }
  }

  function submit() {
    if (value.trim() === '') {
      setError('Stok wajib diisi.');
      return;
    }
    const parsed = updateStockSchema.safeParse({ stock: Number(value) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Stok tidak valid.');
      return;
    }
    void persist(parsed.data.stock);
  }

  function markOutOfStock() {
    setValue('0');
    void persist(0);
  }

  if (!editing) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="secondary"
            disabled={saving}
            aria-label={`Ubah stok ${product.name}`}
            onClick={startEditing}
          >
            Ubah
          </Button>
          {!product.outOfStock ? (
            <Button
              variant="danger"
              disabled={saving}
              aria-label={`Tandai habis ${product.name}`}
              onClick={markOutOfStock}
            >
              Tandai Habis
            </Button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="text-right text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      className="space-y-2 sm:min-w-[14rem]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <Label htmlFor={inputId} className="sr-only">
            Stok {product.name}
          </Label>
          <Input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={value}
            invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            disabled={saving}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
          />
        </div>
        <Button type="submit" loading={saving} loadingLabel="Menyimpan..." disabled={saving}>
          Simpan
        </Button>
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" disabled={saving} onClick={cancelEditing}>
          Batal
        </Button>
        {!product.outOfStock ? (
          <Button
            variant="danger"
            disabled={saving}
            aria-label={`Tandai habis ${product.name}`}
            onClick={markOutOfStock}
          >
            Tandai Habis
          </Button>
        ) : null}
      </div>
    </form>
  );
}
