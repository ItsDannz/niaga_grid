
export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export type PaymentMethod = 'BANK_TRANSFER' | 'QRIS' | 'COD';
export type PaymentStatus = 'UNPAID' | 'PAID';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  BANK_TRANSFER: 'Transfer Bank',
  QRIS: 'QRIS',
  COD: 'Bayar di Tempat (COD)',
};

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
  shippingCost?: number;
  discount?: number;
  voucherCode?: string | null;
  voucherScope?: 'SHIPPING' | 'PRODUCT' | null;
  total: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingLatitude?: number | null;
  shippingLongitude?: number | null;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paidAt?: string | null;
  estimatedDaysMin?: number | null;
  estimatedDaysMax?: number | null;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface OrdersPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedOrders {
  data: OrderSummary[];
  meta: OrdersPaginationMeta;
}

export interface OrdersQuery {
  status?: OrderStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}
