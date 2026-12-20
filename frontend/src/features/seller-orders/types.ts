
import type { OrderStatus, OrdersPaginationMeta } from '@/features/orders/types';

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

export interface PaginatedSellerOrders {
  data: SellerOrderSummary[];
  meta: OrdersPaginationMeta;
}

export interface SellerOrdersQuery {
  status?: OrderStatus;
  page?: number;
  limit?: number;
}
