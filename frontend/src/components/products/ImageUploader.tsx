import { useRef, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { focusRing } from '@/components/ui/styles';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_MB } from '@/features/products/messages';
import type { PendingImageStatus } from '@/features/products/use-pending-images';
import { cn } from '@/lib/cn';

export interface UploaderItem {
  key: string;
  previewUrl: string;
  alt: string;
  status: PendingImageStatus | 'done';
  error?: string;
  removable?: boolean;
}

interface ImageUploaderProps {
  id: string;
  items: UploaderItem[];
  max?: number;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
  onRemove: (key: string) => void;
}

const STATUS_LABEL: Record<UploaderItem['status'], string> = {
  pending: 'Siap diunggah',
  uploading: 'Mengunggah...',
  done: 'Tersimpan',
  error: 'Gagal',
};

export function ImageUploader({
  id,
  items,
  max = 5,
  disabled = false,
  onFilesSelected,
  onRemove,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const full = items.length >= max;
  const hintId = `${id}-hint`;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length > 0) onFilesSelected(files);
  }

  return (
    <section aria-labelledby={`${id}-label`} className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`${id}-label`} className="font-display text-lg font-semibold tracking-tight text-ink">
            Gambar Produk (maks {max})
          </h2>
          <p id={hintId} className="mt-1 text-xs text-ink-soft">
            Format JPEG, PNG, atau WebP. Maksimal {MAX_IMAGE_MB} MB per gambar.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={disabled || full}
          aria-describedby={hintId}
          onClick={() => inputRef.current?.click()}
        >
          Tambah Gambar
        </Button>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(',')}
          multiple
          className="hidden"
          onChange={handleChange}
          disabled={disabled || full}
        />
      </div>

      <p className="text-xs font-medium text-ink-muted" aria-live="polite">
        {items.length} dari {max} gambar dipilih.
        {full ? ' Batas gambar tercapai; hapus salah satu untuk menambah lagi.' : ''}
      </p>

      {items.length === 0 ? (
        <p className="rounded-input border border-dashed border-line bg-subtle px-4 py-6 text-center text-sm text-ink-soft">
          Belum ada gambar dipilih.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="list">
          {items.map((item) => (
            <li key={item.key} className="space-y-2">
              <div
                className={cn(
                  'relative aspect-[4/3] overflow-hidden rounded-input border bg-subtle',
                  item.status === 'error' ? 'border-danger' : 'border-line',
                )}
              >
                {item.previewUrl ? (
                  <Image
                    src={item.previewUrl}
                    alt={item.alt}
                    width={320}
                    height={240}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center px-2 text-center text-xs text-ink-muted">
                    Pratinjau tidak tersedia
                  </span>
                )}

                {item.status === 'uploading' ? (
                  <span
                    role="status"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-canvas/80 text-xs font-medium text-ink"
                  >
                    <span
                      aria-hidden="true"
                      className="size-5 rounded-full border-2 border-ink border-t-transparent motion-safe:animate-spin"
                    />
                    Mengunggah...
                  </span>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2">
                <p
                  className={cn(
                    'text-xs font-medium',
                    item.status === 'error' ? 'text-danger' : item.status === 'done' ? 'text-success' : 'text-ink-muted',
                  )}
                >
                  {STATUS_LABEL[item.status]}
                </p>
                {item.removable !== false ? (
                  <button
                    type="button"
                    onClick={() => onRemove(item.key)}
                    disabled={disabled || item.status === 'uploading'}
                    aria-label={`Hapus gambar ${item.alt}`}
                    className={cn(
                      'rounded-badge px-1.5 py-0.5 text-xs font-semibold text-danger',
                      'enabled:hover:bg-subtle enabled:hover:text-ink disabled:opacity-50',
                      focusRing,
                    )}
                  >
                    Hapus
                  </button>
                ) : null}
              </div>

              {item.error ? (
                <p role="alert" className="text-xs text-danger">
                  {item.error}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
