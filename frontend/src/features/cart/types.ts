
export interface CartItemProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  stock: number;
  isActive: boolean;
  thumbnail: string | null;
}

export interface CartItemResponse {
  id: string;
  productId: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  product: CartItemProduct;
}

export interface CartResponse {
  id: string;
  customerId: string;
  items: CartItemResponse[];
  total: number;
  totalItems: number;
  updatedAt: string;
}
