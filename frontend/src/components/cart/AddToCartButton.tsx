import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button, buttonClasses } from '@/components/ui/button';
import { useAddCartItem } from '@/features/cart/queries';
import { cartErrorMessage } from '@/features/cart/messages';
import { useAuth } from '@/lib/auth';

interface AddToCartButtonProps {
  product: { id: string; name: string; stock: number };
}

export function AddToCartButton({ product }: AddToCartButtonProps) {
  const { status, user } = useAuth();
  const addItem = useAddCartItem();
  const [error, setError] = useState<string | null>(null);
  const outOfStock = product.stock <= 0;

  if (status === 'loading') {
    return <p className="text-sm text-ink-muted">Memeriksa sesi Anda...</p>;
  }

  if (!user) {
    return (
      <Link href="/login" className={buttonClasses('primary', 'w-full sm:w-auto')}>
        Masuk untuk Menambahkan
      </Link>
    );
  }

  if (user.role !== 'CUSTOMER') {
    return <p className="text-sm text-ink-muted">Hanya akun pembeli yang dapat menambahkan produk ke keranjang.</p>;
  }

  async function handleAdd() {
    setError(null);
    try {
      await addItem.mutateAsync({ productId: product.id, qty: 1 });
      toast.success('Produk ditambahkan ke keranjang.');
    } catch (caught) {
      const message = cartErrorMessage(caught, 'Produk gagal ditambahkan ke keranjang.');
      setError(message);
      toast.error(message);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          className="w-full sm:w-auto"
          disabled={outOfStock}
          loading={addItem.isPending}
          loadingLabel="Menambahkan..."
          onClick={() => void handleAdd()}
        >
          Tambah ke Keranjang
        </Button>
        <Link href="/cart" className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink">
          Lihat Keranjang
        </Link>
      </div>
      {outOfStock ? <p className="text-xs font-medium text-danger">Stok habis. Produk belum dapat dibeli.</p> : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
