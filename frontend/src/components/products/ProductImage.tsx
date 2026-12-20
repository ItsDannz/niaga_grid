import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { uploadUrl } from '@/features/products/format';

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function ProductImage({ src, alt, className, sizes, priority = false }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src) && failedSrc === src;

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={alt ? `Gambar ${alt} tidak tersedia` : 'Gambar produk tidak tersedia'}
        className={cn('flex items-center justify-center bg-subtle text-ink-muted', className)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-8"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m5 18 5-5 3 3 2-2 4 4" />
        </svg>
      </span>
    );
  }

  return (
    <Image
      src={uploadUrl(src)}
      alt={alt}
      width={640}
      height={480}
      unoptimized
      priority={priority}
      sizes={sizes}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
