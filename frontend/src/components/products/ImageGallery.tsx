import { useState, type KeyboardEvent } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/components/ui/styles';
import type { ProductImage as ProductImageType } from '@/features/products/types';
import { cn } from '@/lib/cn';
import { ProductImage } from './ProductImage';

interface ImageGalleryProps {
  images: ProductImageType[];
  productName: string;
  isLoading?: boolean;
}

export function ImageGallery({ images, productName, isLoading = false }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (isLoading) {
    return (
      <div role="status" aria-busy="true" className="space-y-3">
        <span className="sr-only">Memuat galeri gambar...</span>
        <Skeleton className="aspect-[4/3] w-full rounded-card" />
        <div className="flex gap-2" aria-hidden="true">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="size-16 rounded-input" />
          ))}
        </div>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="space-y-2">
        <ProductImage src={null} alt={productName} className="aspect-[4/3] w-full rounded-card" />
        <p className="text-xs text-ink-muted">Belum ada gambar untuk produk ini.</p>
      </div>
    );
  }

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const active = images[safeIndex] ?? images[0];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + images.length) % images.length);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % images.length);
    }
    if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    }
    if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(images.length - 1);
    }
  };

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Galeri gambar produk"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={cn('overflow-hidden rounded-card border border-line bg-subtle', focusRing)}
      >
        <ProductImage
          src={active.path}
          alt={active.alt || productName}
          priority
          className="aspect-[4/3] w-full object-cover"
        />
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Pilih gambar produk">
        {images.map((image, index) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Tampilkan gambar ${index + 1} dari ${images.length}`}
              aria-current={index === safeIndex ? 'true' : undefined}
              className={cn(
                'size-16 overflow-hidden rounded-input border bg-subtle',
                index === safeIndex ? 'border-brand ring-2 ring-brand' : 'border-line hover:border-brand',
                focusRing,
              )}
            >
              <ProductImage
                src={image.path}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
