import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { ImageUploader, type UploaderItem } from '@/components/products/ImageUploader';
import { ProductForm } from '@/components/products/ProductForm';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingPanel } from '@/components/ui/skeleton';
import { uploadUrl } from '@/features/products/format';
import { MAX_IMAGES, imageErrorMessage, productErrorMessage } from '@/features/products/messages';
import {
  useCategories,
  useDeleteProductImage,
  useSellerProduct,
  useUpdateProduct,
  useUploadProductImage,
} from '@/features/products/queries';
import type { ProductFormOutput } from '@/features/products/schemas';
import { usePendingImages } from '@/features/products/use-pending-images';
import { ApiError } from '@/lib/api';

export default function EditProductPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  const productQuery = useSellerProduct(id);
  const product = productQuery.data;
  const categories = useCategories();
  const updateProduct = useUpdateProduct();
  const uploadImage = useUploadProductImage();
  const removeImage = useDeleteProductImage();
  const pending = usePendingImages(MAX_IMAGES);
  const [serverError, setServerError] = useState<{ id: string; message: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const clearPending = pending.clear;

  useEffect(() => {
    clearPending();
  }, [id, clearPending]);

  async function handleSubmit(values: ProductFormOutput) {
    if (!product) return;
    setServerError(null);
    try {
      await updateProduct.mutateAsync({
        id: product.id,
        input: {
          name: values.name,
          description: values.description,
          price: values.price,
          stock: values.stock,
          categoryId: values.categoryId,
          isActive: Boolean(values.isActive),
        },
      });
      toast.success('Produk berhasil disimpan.');
    } catch (error) {
      const message = productErrorMessage(error);
      setServerError({ id: product.id, message });
      toast.error(message);
    }
  }

  async function handleFilesSelected(files: File[]) {
    if (!product) return;
    const created = pending.addFiles(files);
    setUploading(true);
    for (const item of created) {
      if (item.status === 'error') {
        if (item.error) toast.error(item.error);
        continue;
      }
      pending.setStatus(item.key, 'uploading');
      try {
        await uploadImage.mutateAsync({ productId: product.id, file: item.file });
        pending.remove(item.key);
        toast.success('Gambar berhasil diunggah.');
      } catch (error) {
        const message = imageErrorMessage(error);
        pending.setStatus(item.key, 'error', message);
        toast.error(message);
      }
    }
    setUploading(false);
  }

  async function handleRemove(key: string) {
    if (!product) return;
    const existing = product.images.find((image) => image.id === key);
    if (!existing) {
      pending.remove(key);
      return;
    }
    if (!globalThis.confirm('Hapus gambar ini?')) return;
    try {
      await removeImage.mutateAsync({ productId: product.id, imageId: existing.id });
      toast.success('Gambar berhasil dihapus.');
    } catch (error) {
      toast.error(imageErrorMessage(error));
    }
  }

  const items: UploaderItem[] = [
    ...(product?.images.map((image, index) => ({
      key: image.id,
      previewUrl: uploadUrl(image.path),
      alt: image.alt || `${product.name} gambar ${index + 1}`,
      status: 'done' as const,
    })) ?? []),
    ...pending.items.map((item, index) => ({
      key: item.key,
      previewUrl: item.previewUrl,
      alt: `Gambar baru ${index + 1}`,
      status: item.status,
      error: item.error,
    })),
  ];

  const notFound = productQuery.error instanceof ApiError && productQuery.error.statusCode === 404;
  const forbidden = productQuery.error instanceof ApiError && productQuery.error.statusCode === 403;

  return (
    <AppLayout variant="workspace" width="form">
      <Head>
        <title>Ubah Produk | NiagaGrid</title>
      </Head>

      <ProtectedRoute allowedRoles={['SELLER']}>
        <div className="space-y-6">
          <div>
            <Link href="/seller/products" className="text-sm font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink">
              ← Kembali ke Produk Saya
            </Link>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Ubah Produk</h1>
            {product ? <p className="mt-2 text-sm text-ink-soft sm:text-base">{product.name}</p> : null}
          </div>

          {!router.isReady || productQuery.isPending ? <LoadingPanel label="Memuat produk..." /> : null}

          {productQuery.isError ? (
            <Alert
              title={
                forbidden
                  ? 'Akses ditolak (403)'
                  : notFound
                    ? 'Produk tidak ditemukan.'
                    : 'Produk tidak dapat dimuat'
              }
              action={
                <div className="flex flex-wrap gap-2">
                  {!notFound && !forbidden ? (
                    <Button variant="secondary" onClick={() => void productQuery.refetch()}>
                      Coba Lagi
                    </Button>
                  ) : null}
                  <Link href="/seller/products" className={buttonClasses('secondary')}>
                    Kembali ke Produk Saya
                  </Link>
                </div>
              }
            >
              {forbidden
                ? 'Anda tidak memiliki izin untuk mengubah produk ini.'
                : notFound
                  ? 'Produk yang Anda cari tidak tersedia.'
                  : 'Periksa koneksi internet Anda, lalu coba lagi.'}
            </Alert>
          ) : null}

          {product ? (
            <>
              <Card>
                <ProductForm
                  key={product.id}
                  mode="edit"
                  categories={categories.data ?? []}
                  categoriesLoading={categories.isPending}
                  categoriesError={categories.isError}
                  defaultValues={{
                    name: product.name,
                    description: product.description,
                    price: product.price,
                    stock: product.stock,
                    categoryId: product.categoryId,
                    isActive: product.isActive,
                  }}
                  pending={updateProduct.isPending}
                  serverError={serverError?.id === product.id ? serverError.message : null}
                  onSubmit={handleSubmit}
                />
              </Card>

              <Card>
                <ImageUploader
                  id="edit-product-images"
                  items={items}
                  max={MAX_IMAGES}
                  disabled={updateProduct.isPending || uploading || removeImage.isPending}
                  onFilesSelected={handleFilesSelected}
                  onRemove={handleRemove}
                />
              </Card>
            </>
          ) : null}
        </div>
      </ProtectedRoute>
    </AppLayout>
  );
}
