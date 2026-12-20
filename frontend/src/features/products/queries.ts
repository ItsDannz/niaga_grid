import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type {
  CatalogQuery,
  Category,
  CreateProductInput,
  PaginatedProducts,
  ProductDetail,
  ProductImage,
  SellerProductsQuery,
  UpdateProductInput,
} from './types';

export const productKeys = {
  all: ['products'] as const,
  catalog: (query: CatalogQuery) => ['products', 'catalog', query] as const,
  detail: (slug: string) => ['products', 'detail', slug] as const,
  sellerRoot: ['seller-products'] as const,
  sellerList: (query: SellerProductsQuery) => ['seller-products', 'list', query] as const,
  sellerDetail: (id: string) => ['seller-products', 'detail', id] as const,
  categories: ['categories'] as const,
};

function withParams(path: string, entries: Array<[string, unknown]>): string {
  const params = new URLSearchParams();
  for (const [key, raw] of entries) {
    if (raw === undefined || raw === null) continue;
    if (typeof raw === 'string') {
      const value = raw.trim();
      if (value) params.set(key, value);
      continue;
    }
    params.set(key, String(raw));
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export function buildCatalogPath(query: CatalogQuery): string {
  return withParams('/products', [
    ['q', query.q],
    ['category', query.category],
    ['minPrice', query.minPrice],
    ['maxPrice', query.maxPrice],
    ['inStock', query.inStock],
    ['sort', query.sort ?? 'newest'],
    ['page', query.page ?? 1],
    ['limit', query.limit ?? 12],
  ]);
}

export function buildSellerProductsPath(query: SellerProductsQuery): string {
  return withParams('/seller/products', [
    ['q', query.q],
    ['isActive', query.isActive],
    ['page', query.page ?? 1],
    ['limit', query.limit ?? 12],
  ]);
}

export function fetchCatalog(query: CatalogQuery): Promise<PaginatedProducts> {
  return apiFetch<PaginatedProducts>(buildCatalogPath(query));
}

export function fetchCategories(): Promise<Category[]> {
  return apiFetch<{ data: Category[] }>('/categories').then((body) => body.data);
}

export function fetchProductDetail(slug: string): Promise<ProductDetail> {
  return apiFetch<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
}

export function fetchSellerProducts(query: SellerProductsQuery): Promise<PaginatedProducts> {
  return apiFetch<PaginatedProducts>(buildSellerProductsPath(query));
}

export function fetchSellerProduct(id: string): Promise<ProductDetail> {
  return apiFetch<ProductDetail>(`/seller/products/${encodeURIComponent(id)}`);
}

export function createProduct(input: CreateProductInput): Promise<ProductDetail> {
  return apiFetch<ProductDetail>('/products', { method: 'POST', body: JSON.stringify(input) });
}

export function updateProduct({ id, input }: { id: string; input: UpdateProductInput }): Promise<ProductDetail> {
  return apiFetch<ProductDetail>(`/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteProduct(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function uploadProductImage({ productId, file }: { productId: string; file: File }): Promise<ProductImage> {
  const form = new FormData();
  form.append('image', file);
  return apiFetch<ProductImage>(`/products/${encodeURIComponent(productId)}/images`, {
    method: 'POST',
    body: form,
  });
}

export function deleteProductImage({
  productId,
  imageId,
}: {
  productId: string;
  imageId: string;
}): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(
    `/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
    { method: 'DELETE' },
  );
}

function invalidateProductCaches(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: productKeys.all });
  void queryClient.invalidateQueries({ queryKey: productKeys.sellerRoot });
}

export function useCategories() {
  return useQuery({
    queryKey: productKeys.categories,
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCatalogProducts(query: CatalogQuery) {
  return useQuery({
    queryKey: productKeys.catalog(query),
    queryFn: () => fetchCatalog(query),
    placeholderData: keepPreviousData,
  });
}

export function useProductDetail(slug: string | undefined) {
  return useQuery({
    queryKey: productKeys.detail(slug ?? ''),
    queryFn: () => fetchProductDetail(slug as string),
    enabled: Boolean(slug),
  });
}

export function useSellerProducts(query: SellerProductsQuery) {
  return useQuery({
    queryKey: productKeys.sellerList(query),
    queryFn: () => fetchSellerProducts(query),
    placeholderData: keepPreviousData,
  });
}

export function useSellerProduct(id: string | undefined) {
  return useQuery({
    queryKey: productKeys.sellerDetail(id ?? ''),
    queryFn: () => fetchSellerProduct(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => invalidateProductCaches(queryClient),
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProduct,
    onSuccess: () => invalidateProductCaches(queryClient),
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => invalidateProductCaches(queryClient),
  });
}

export function useUploadProductImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadProductImage,
    onSuccess: () => invalidateProductCaches(queryClient),
  });
}

export function useDeleteProductImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProductImage,
    onSuccess: () => invalidateProductCaches(queryClient),
  });
}
