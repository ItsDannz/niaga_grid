import { OrderStatus, PaymentMethod, PaymentStatus, Prisma, VoucherScope } from '../../generated/prisma/client.js';

export const orderInclude = {
  items: { orderBy: { id: 'asc' } },
} satisfies Prisma.OrderInclude;

export type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export interface OrderItemResponse {
  id: string;
  productId: string;
  sellerId: string;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  qty: number;
  lineTotal: number;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  total: number;
  totalItems: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  shippingCost: number;
  discount: number;
  voucherCode: string | null;
  voucherScope: VoucherScope | null;
  total: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingLatitude: number | null;
  shippingLongitude: number | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paidAt: string | null;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
}

export function toOrderItemResponse(item: OrderWithItems['items'][number]): OrderItemResponse {
  return {
    id: item.id,
    productId: item.productId,
    sellerId: item.sellerId,
    productNameSnapshot: item.productNameSnapshot,
    unitPriceSnapshot: item.unitPriceSnapshot,
    qty: item.qty,
    lineTotal: item.lineTotal,
  };
}

export function toOrderSummary(order: {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  total: number;
  createdAt: Date;
  updatedAt: Date;
  items: { qty: number }[];
}): OrderSummary {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    subtotal: order.subtotal,
    total: order.total,
    totalItems: order.items.reduce((sum, item) => sum + item.qty, 0),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export function toOrderDetail(order: OrderWithItems): OrderDetail {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    discount: order.discount,
    voucherCode: order.voucherCode,
    voucherScope: order.voucherScope,
    total: order.total,
    shippingName: order.shippingName,
    shippingPhone: order.shippingPhone,
    shippingAddress: order.shippingAddress,
    shippingCity: order.shippingCity,
    shippingPostalCode: order.shippingPostalCode,
    shippingLatitude: order.shippingLatitude,
    shippingLongitude: order.shippingLongitude,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    estimatedDaysMin: order.estimatedDaysMin,
    estimatedDaysMax: order.estimatedDaysMax,
    items: order.items.map(toOrderItemResponse),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}
