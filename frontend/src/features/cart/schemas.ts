import { z } from 'zod';

export const addCartItemSchema = z.object({
  productId: z.string().uuid('Produk tidak valid.'),
  qty: z.coerce
    .number({ error: 'Qty wajib diisi.' })
    .int('Qty harus bilangan bulat.')
    .min(1, 'Qty minimal 1.'),
});

export const updateCartItemSchema = z.object({
  qty: z.coerce
    .number({ error: 'Qty wajib diisi.' })
    .int('Qty harus bilangan bulat.')
    .min(1, 'Qty minimal 1.'),
});

export type AddCartItemInput = z.input<typeof addCartItemSchema>;
export type AddCartItemOutput = z.output<typeof addCartItemSchema>;
export type UpdateCartItemOutput = z.output<typeof updateCartItemSchema>;
