import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { ImageUploader } from '@/components/products/ImageUploader';
import { ProductForm } from '@/components/products/ProductForm';
import { Card } from '@/components/ui/card';
import { MAX_IMAGES, imageErrorMessage, productErrorMessage } from '@/features/products/messages';
import { useCategories, useCreateProduct, useUploadProductImage } from '@/features/products/queries';
import type { ProductFormOutput } from '@/features/products/schemas';
import { usePendingImages } from '@/features/products/use-pending-images';

export default function NewProductPage() {
  const router = useRouter();
  const categories = useCategories();
  const createProduct = useCreateProduct();
  const uploadImage = useUploadProductImage();
  const pending = usePendingImages(MAX_IMAGES);
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleSubmit(values: ProductFormOutput) {
    setServerError(null);
    try {
      const product = await createProduct.mutateAsync({
        name: values.name,
        description: values.description,
        price: values.price,
        stock: values.stock,
        categoryId: values.categoryId,
      });

      const queue = pending.items.filter((item) => item.status === 'pending');
      let failed = 0;
      setUploading(true);
      for (const item of queue) {
        pending.setStatus(item.key, 'uploading');
        try {
          await uploadImage.mutateAsync({ productId: product.id, file: item.file });
          pending.setStatus(item.key, 'done');
        } catch (error) {
          failed += 1;
          pending.setStatus(item.key, 'error', imageErrorMessage(error));
        }
      }
      setUploading(false);

      if (failed > 0) {
        toast.error('Produk berhasil dibuat, tetapi sebagian gambar gagal diunggah.');
        await router.push(`/seller/products/${product.id}/edit`);
        return;
      }

      toast.success('Produk berhasil disimpan.');
      await router.push('/seller/products');
    } catch (error) {
      setUploading(false);
      const message = productErrorMessage(error);
      setServerError(message);
      toast.error(message);
    }
  }

  return (
    <AppLayout variant="workspace" width="form">
      <Head>
        <title>Tambah Produk Baru | NiagaGrid</title>
      </Head>

      <ProtectedRoute allowedRoles={['SELLER']}>
        <div className="space-y-6">
          <div>
            <Link href="/seller/products" className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink">
              ← Kembali ke Produk Saya
            </Link>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Tambah Produk Baru</h1>
            <p className="mt-2 text-sm text-ink-soft sm:text-base">
              Lengkapi informasi produk, lalu unggah hingga {MAX_IMAGES} gambar.
            </p>
          </div>

          <Card>
            <ProductForm
              mode="create"
              categories={categories.data ?? []}
              categoriesLoading={categories.isPending}
              categoriesError={categories.isError}
              pending={createProduct.isPending || uploading}
              serverError={serverError}
              onSubmit={handleSubmit}
            />
          </Card>

          <Card>
            <ImageUploader
              id="new-product-images"
              items={pending.items.map((item, index) => ({
                key: item.key,
                previewUrl: item.previewUrl,
                alt: `Gambar baru ${index + 1}`,
                status: item.status,
                error: item.error,
              }))}
              max={MAX_IMAGES}
              disabled={createProduct.isPending || uploading}
              onFilesSelected={pending.addFiles}
              onRemove={pending.remove}
            />
          </Card>
        </div>
      </ProtectedRoute>
    </AppLayout>
  );
}
