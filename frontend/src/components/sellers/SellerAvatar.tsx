import { useState } from 'react';
import Image from 'next/image';
import { uploadUrl } from '@/features/products/format';
import { cn } from '@/lib/cn';

interface SellerAvatarProps {
  name: string;
  avatar?: string | null;
  className?: string;
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?'
  );
}

export function SellerAvatar({ name, avatar, className }: SellerAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(avatar) && failedSrc !== avatar;

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-canvas font-display text-sm font-semibold text-ink',
        className,
      )}
    >
      {showImage && avatar ? (
        <Image
          src={uploadUrl(avatar)}
          alt=""
          fill
          unoptimized
          sizes="96px"
          className="object-cover"
          onError={() => setFailedSrc(avatar)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
