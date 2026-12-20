import { z } from 'zod';
import { INVENTORY_FILTERS } from './types';

export const inventoryQuerySchema = z.object({
  filter: z.enum(INVENTORY_FILTERS).default('all'),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(50).default(10),
});

export const updateStockSchema = z.object({
  stock: z
    .number({ error: 'Stok wajib diisi.' })
    .int('Stok harus bilangan bulat.')
    .min(0, 'Stok tidak boleh negatif.'),
});

export type InventoryQueryInput = z.input<typeof inventoryQuerySchema>;
export type UpdateStockInput = z.input<typeof updateStockSchema>;
export type UpdateStockOutput = z.output<typeof updateStockSchema>;
