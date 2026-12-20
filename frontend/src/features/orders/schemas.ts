import { z } from 'zod';

export const createOrderSchema = z.object({
  shippingName: z
    .string()
    .trim()
    .min(1, 'Nama penerima wajib diisi.')
    .max(200, 'Nama penerima maksimal 200 karakter.'),
  shippingPhone: z
    .string()
    .trim()
    .regex(/^[0-9+()\-\s]{6,20}$/, 'Format nomor telepon tidak valid (6–20 digit, boleh + ( ) - spasi).'),
  shippingAddress: z
    .string()
    .trim()
    .min(1, 'Alamat wajib diisi.')
    .max(500, 'Alamat maksimal 500 karakter.'),
  shippingCity: z
    .string()
    .trim()
    .min(1, 'Kota wajib diisi.')
    .max(100, 'Kota maksimal 100 karakter.'),
  shippingPostalCode: z
    .string()
    .trim()
    .min(1, 'Kode pos wajib diisi.')
    .max(20, 'Kode pos maksimal 20 karakter.'),
  paymentMethod: z.enum(['BANK_TRANSFER', 'QRIS', 'COD']).default('BANK_TRANSFER'),
  shippingLatitude: z.number().min(-90, 'Latitude tidak valid.').max(90, 'Latitude tidak valid.').optional(),
  shippingLongitude: z.number().min(-180, 'Longitude tidak valid.').max(180, 'Longitude tidak valid.').optional(),
  userVoucherId: z.string().max(64, 'Voucher tidak valid.').optional(),
});

export type CreateOrderValues = z.input<typeof createOrderSchema>;
export type CreateOrderOutput = z.output<typeof createOrderSchema>;
