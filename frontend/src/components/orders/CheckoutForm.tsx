import { useCallback } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField, FormSelect, FormTextarea } from '@/components/ui/form-field';
import { CheckoutMap, type CheckoutMapResult } from './CheckoutMap';
import {
  createOrderSchema,
  type CreateOrderOutput,
  type CreateOrderValues,
} from '@/features/orders/schemas';
import { formatRupiah } from '@/features/products/format';
import { useShippingEstimate } from '@/features/shipping/queries';
import { useVouchers } from '@/features/vouchers/queries';

interface CheckoutFormProps {
  defaultName?: string;
  pending?: boolean;
  disabled?: boolean;
  serverError?: string | null;
  onSubmit: (values: CreateOrderOutput) => void;
}

export function CheckoutForm({ defaultName = '', pending = false, disabled = false, serverError, onSubmit }: CheckoutFormProps) {
  const {
    register,
    setValue,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrderValues, unknown, CreateOrderOutput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      shippingName: defaultName,
      shippingPhone: '',
      shippingAddress: '',
      shippingCity: '',
      shippingPostalCode: '',
      paymentMethod: 'BANK_TRANSFER',
      shippingLatitude: undefined,
      shippingLongitude: undefined,
      userVoucherId: '',
    },
  });

  const busy = pending || isSubmitting || disabled;
  const cityValue = useWatch({ control, name: 'shippingCity' }) ?? '';
  const selectedVoucherId = useWatch({ control, name: 'userVoucherId' }) ?? '';
  const shippingEstimate = useShippingEstimate(cityValue);
  const vouchersQuery = useVouchers();
  const availableVouchers = (vouchersQuery.data?.vouchers ?? []).filter((voucher) => voucher.status === 'AVAILABLE');
  const selectedVoucher = availableVouchers.find((voucher) => voucher.id === selectedVoucherId);
  const voucherDiscount =
    selectedVoucher && shippingEstimate.data
      ? Math.min(
          selectedVoucher.discountAmount,
          selectedVoucher.scope === 'PRODUCT' ? shippingEstimate.data.subtotal : shippingEstimate.data.shippingCost,
        )
      : 0;

  const handleMapSelect = useCallback(
    (result: CheckoutMapResult) => {
      setValue('shippingAddress', result.address.slice(0, 500), { shouldDirty: true, shouldValidate: true });
      if (result.city) {
        setValue('shippingCity', result.city.slice(0, 100), { shouldDirty: true, shouldValidate: true });
      }
      if (result.postalCode) {
        setValue('shippingPostalCode', result.postalCode.slice(0, 20), { shouldDirty: true, shouldValidate: true });
      }
      setValue('shippingLatitude', result.latitude, { shouldDirty: true });
      setValue('shippingLongitude', result.longitude, { shouldDirty: true });
    },
    [setValue],
  );

  return (
    <form noValidate aria-busy={busy} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {serverError ? <Alert title="Pesanan gagal dibuat">{serverError}</Alert> : null}

      <FormField
        id="checkout-name"
        label="Nama Penerima"
        autoComplete="name"
        placeholder="Nama lengkap penerima"
        required
        disabled={busy}
        error={errors.shippingName?.message}
        {...register('shippingName')}
      />

      <FormField
        id="checkout-phone"
        label="No. Telepon"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="0812xxxxxxx"
        required
        hint="6–20 karakter, boleh angka, +, (), -, dan spasi."
        disabled={busy}
        error={errors.shippingPhone?.message}
        {...register('shippingPhone')}
      />

      <FormTextarea
        id="checkout-address"
        label="Alamat"
        autoComplete="street-address"
        placeholder="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
        rows={3}
        required
        disabled={busy}
        error={errors.shippingAddress?.message}
        {...register('shippingAddress')}
      />

      <CheckoutMap onSelect={handleMapSelect} disabled={busy} />

      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]">
        <FormField
          id="checkout-city"
          label="Kota"
          autoComplete="address-level2"
          placeholder="Contoh: Surabaya"
          required
          disabled={busy}
          error={errors.shippingCity?.message}
          {...register('shippingCity')}
        />
        <FormField
          id="checkout-postal-code"
          label="Kode Pos"
          autoComplete="postal-code"
          placeholder="60111"
          required
          disabled={busy}
          error={errors.shippingPostalCode?.message}
          {...register('shippingPostalCode')}
        />
      </div>

      <div className="space-y-3 rounded-card border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold tracking-tight text-ink">Estimasi Ongkir</h2>
          {shippingEstimate.isFetching ? (
            <span className="text-xs text-ink-muted">Menghitung ongkir...</span>
          ) : null}
        </div>
        {cityValue.trim().length < 3 ? (
          <p className="text-xs text-ink-soft">
            Isi field Kota tujuan untuk melihat estimasi ongkir per toko.
          </p>
        ) : shippingEstimate.isError ? (
          <p role="status" className="text-xs font-medium text-ink-soft">
            Estimasi ongkir belum dapat dihitung. Pastikan keranjang berisi produk dan koneksi tersedia.
          </p>
        ) : shippingEstimate.data ? (
          <>
            <ul className="space-y-1.5 text-xs text-ink-soft">
              {shippingEstimate.data.groups.map((group) => (
                <li key={group.sellerId} className="flex flex-wrap items-start justify-between gap-2">
                  <span>
                    <span className="font-medium text-ink">{group.sellerName || 'Toko'}</span>
                    {group.storeCity ? ` (${group.storeCity})` : ''} · {group.itemCount} item ·{' '}
                    {group.estimatedDaysMin}–{group.estimatedDaysMax} hari
                  </span>
                  <span className="font-body font-medium tabular-nums text-ink">
                    {formatRupiah(group.shippingCost)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-soft">Subtotal produk</dt>
                <dd className="font-body tabular-nums text-ink">{formatRupiah(shippingEstimate.data.subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-soft">Total ongkir</dt>
                <dd className="font-body tabular-nums text-ink">{formatRupiah(shippingEstimate.data.shippingCost)}</dd>
              </div>
              {selectedVoucher && voucherDiscount > 0 ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-soft">
                    {selectedVoucher.scope === 'PRODUCT' ? 'Diskon barang' : 'Diskon ongkir'}{' '}
                    <span className="font-mono text-xs">({selectedVoucher.code})</span>
                  </dt>
                  <dd className="font-body tabular-nums text-success">−{formatRupiah(voucherDiscount)}</dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3 font-medium">
                <dt className="text-ink">Estimasi total</dt>
                <dd className="font-body tabular-nums text-ink">
                  {formatRupiah(shippingEstimate.data.total - voucherDiscount)}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] text-ink-muted">
              Estimasi tiba {shippingEstimate.data.estimatedDaysMin}–{shippingEstimate.data.estimatedDaysMax} hari kerja.
              Ongkir final dihitung ulang server saat pesanan dibuat (kota sama Rp 10.000, provinsi sama Rp 18.000, beda
              provinsi Rp 30.000 per toko).
            </p>
          </>
        ) : null}
      </div>

      <div className="border-t border-line pt-5">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Pembayaran</h2>
        <p className="mt-1 text-sm text-ink-soft">Pilih kupon ongkir dan metode pembayaran untuk pesanan ini.</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <FormSelect
            id="checkout-voucher"
            label="Kupon Ongkir (opsional)"
            disabled={busy}
            hint="Kupon ongkir memotong ongkir; kupon barang memotong subtotal barang. Kupon terpakai setelah pesanan dibuat."
            error={errors.userVoucherId?.message}
            {...register('userVoucherId')}
          >
            <option value="">Tanpa kupon</option>
            {availableVouchers.map((voucher) => (
              <option key={voucher.id} value={voucher.id}>
                {voucher.scope === 'PRODUCT' ? '[Barang] ' : '[Ongkir] '}
                {voucher.title} — s.d. {formatRupiah(voucher.discountAmount)}
              </option>
            ))}
          </FormSelect>
          <FormSelect
            id="checkout-payment"
            label="Metode Pembayaran"
            disabled={busy}
            hint="Pembayaran disimulasikan: status berubah setelah Anda menekan Bayar Sekarang di detail pesanan."
            error={errors.paymentMethod?.message}
            {...register('paymentMethod')}
          >
            <option value="BANK_TRANSFER">Transfer Bank</option>
            <option value="QRIS">QRIS</option>
            <option value="COD">Bayar di Tempat (COD)</option>
          </FormSelect>
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          {vouchersQuery.isError
            ? 'Daftar kupon gagal dimuat; pesanan tetap dapat dibuat tanpa kupon.'
            : availableVouchers.length === 0
              ? 'Belum ada kupon tersedia. '
              : ''}
          <Link
            href="/vouchers"
            className="font-medium text-ink underline decoration-brand decoration-2 underline-offset-4 hover:text-ink-soft"
          >
            Kelola kupon di halaman Voucher
          </Link>
          .
        </p>
      </div>

      <div className="border-t border-line pt-5">
        <Button type="submit" loading={busy} loadingLabel="Memproses..." className="w-full sm:w-auto">
          Buat Pesanan
        </Button>
      </div>
    </form>
  );
}
