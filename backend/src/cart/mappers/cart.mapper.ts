import { Prisma } from '../../generated/prisma/client.js';

export const cartItemInclude = {
  product: {
    include: {
      images: { orderBy: { order: 'asc' }, take: 1 },
    },
  },
} satisfies Prisma.CartItemInclude;

export const cartInclude = {
  items: { include: cartItemInclude, orderBy: { id: 'asc' } },
} satisfies Prisma.CartInclude;

type CartItemWithProduct = Prisma.CartItemGetPayload<{ include: typeof cartItemInclude }>;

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

export type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

function toCartItemResponse(item: CartItemWithProduct): CartItemResponse {
  const unitPrice = item.product.price;
  return {
    id: item.id,
    productId: item.productId,
    qty: item.qty,
    unitPrice,
    lineTotal: unitPrice * item.qty,
    product: {
      id: item.product.id,
      slug: item.product.slug,
      name: item.product.name,
      price: unitPrice,
      stock: item.product.stock,
      isActive: item.product.isActive,
      thumbnail: item.product.images[0]?.path ?? null,
    },
  };
}

export function toCartResponse(cart: CartWithItems): CartResponse {
  const items = cart.items.map(toCartItemResponse);
  return {
    id: cart.id,
    customerId: cart.customerId,
    items,
    total: items.reduce((sum, item) => sum + item.lineTotal, 0),
    totalItems: items.reduce((sum, item) => sum + item.qty, 0),
    updatedAt: cart.updatedAt.toISOString(),
  };
}
