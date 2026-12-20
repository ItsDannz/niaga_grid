import { OrderStatus } from '../../generated/prisma/client.js';

export interface SellerOrderItemResponse {
  id: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  qty: number;
  lineTotal: number;
}

export interface SellerOrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalItems: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SellerOrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  items: SellerOrderItemResponse[];
  totalItems: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

interface SellerOrderItemRow {
  id: string;
  productId: string;
  sellerId: string;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  qty: number;
  lineTotal: number;
}

interface SellerOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  createdAt: Date;
  updatedAt: Date;
  items: SellerOrderItemRow[];
}

export function toSellerOrderSummary(order: {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  items: { qty: number; lineTotal: number }[];
}): SellerOrderSummary {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    totalItems: sumBy(order.items, (item) => item.qty),
    totalAmount: sumBy(order.items, (item) => item.lineTotal),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export function toSellerOrderDetail(order: SellerOrderRow, sellerId: string): SellerOrderDetail {
  const items = order.items.filter((item) => item.sellerId === sellerId);
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    shippingName: order.shippingName,
    shippingPhone: order.shippingPhone,
    shippingAddress: order.shippingAddress,
    shippingCity: order.shippingCity,
    shippingPostalCode: order.shippingPostalCode,
    items: items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productNameSnapshot: item.productNameSnapshot,
      unitPriceSnapshot: item.unitPriceSnapshot,
      qty: item.qty,
      lineTotal: item.lineTotal,
    })),
    totalItems: sumBy(items, (item) => item.qty),
    totalAmount: sumBy(items, (item) => item.lineTotal),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

function sumBy<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((sum, item) => sum + pick(item), 0);
}
