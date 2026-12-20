import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { useAddWishlistItem, useRemoveWishlistItem, useWishlist } from './queries';

export function useWishlistToggle(productId: string) {
  const router = useRouter();
  const { status } = useAuth();
  const authenticated = status === 'authenticated';
  const wishlist = useWishlist(authenticated);
  const addItem = useAddWishlistItem();
  const removeItem = useRemoveWishlistItem();
  const isWishlisted = wishlist.data?.data.some((product) => product.id === productId) ?? false;
  const pending = addItem.isPending || removeItem.isPending;

  async function toggle() {
    if (!authenticated) {
      toast.info('Masuk terlebih dahulu untuk menyimpan produk favorit.');
      void router.push('/login');
      return;
    }
    try {
      if (isWishlisted) {
        await removeItem.mutateAsync(productId);
        toast.success('Produk dihapus dari favorit.');
      } else {
        await addItem.mutateAsync(productId);
        toast.success('Produk ditambahkan ke favorit.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Favorit gagal diperbarui.';
      toast.error(message || 'Favorit gagal diperbarui.');
    }
  }

  return { isWishlisted, pending, toggle };
}
