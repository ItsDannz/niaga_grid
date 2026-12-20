import { z } from 'zod';
import { ORDER_STATUSES, type OrderStatus } from '@/features/orders/types';

export const sellerOrderStatusSchema = z.enum(ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]);

export const sellerOrdersQuerySchema = z.object({
  status: sellerOrderStatusSchema.optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(50).default(10),
});

export const updateOrderStatusSchema = z.object({
  status: sellerOrderStatusSchema,
});

export type SellerOrdersQueryInput = z.input<typeof sellerOrdersQuerySchema>;
export type SellerOrdersQueryOutput = z.output<typeof sellerOrdersQuerySchema>;
