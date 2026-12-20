
import type { OrderStatus } from '@/features/orders/types';

export type TrendRange = 'day' | 'week' | 'month';

export const TREND_RANGES: readonly TrendRange[] = ['day', 'week', 'month'];

export interface PeriodMetric {
  today: number;
  thisWeek: number;
  thisMonth: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  sku: string;
  qtySold: number;
  revenue: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  stock: number;
  thumbnail: string | null;
}

export interface OrderStatusCount {
  status: OrderStatus;
  count: number;
}

export interface DashboardSummary {
  revenue: PeriodMetric;
  orderCount: PeriodMetric;
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  orderStatusBreakdown: OrderStatusCount[];
}

export interface TrendPoint {
  bucket: string;
  revenue: number;
  orderCount: number;
}

export interface TrendResponse {
  range: TrendRange;
  points: TrendPoint[];
}
