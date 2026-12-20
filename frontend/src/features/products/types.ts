export interface Category {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  path: string;
  alt: string;
  order: number;
}

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  price: number;
  stock: number;
  soldCount: number;
  isActive: boolean;
  category: Category;
  thumbnail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDetail {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  sku: string;
  soldCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category: Category;
  images: ProductImage[];
  seller?: {
    id: string;
    name: string;
    avatar?: string | null;
    storeCity: string | null;
    storeProvince: string | null;
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedProducts {
  data: ProductSummary[];
  meta: PaginationMeta;
}

export type ProductSort = 'price_asc' | 'price_desc' | 'newest' | 'popular';

export interface CatalogQuery {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: ProductSort;
  page?: number;
  limit?: number;
}

export interface SellerProductsQuery {
  q?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateProductInput {
  name: string;
  description: string;
  price: number;
  stock: number;
  categoryId: string;
}

export type UpdateProductInput = Partial<CreateProductInput> & { isActive?: boolean };
