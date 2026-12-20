import Image from 'next/image';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/components/ui/styles';
import { useCategories } from '@/features/products/queries';
import { cn } from '@/lib/cn';

const CATEGORY_IMAGES: Record<string, string> = {
  elektronik: '/images/home/categories/elektronik-headphone.png',
  fashion: '/images/home/categories/fashion.png',
  'rumah-tangga': '/images/home/categories/rumah-tangga.png',
};

function CategoryIcon({ slug, className }: { slug: string; className: string }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
  };
  if (slug === 'elektronik') {
    return (
      <svg {...props}>
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
        <rect x="2.5" y="13" width="4.5" height="7" rx="2" />
        <rect x="17" y="13" width="4.5" height="7" rx="2" />
      </svg>
    );
  }
  if (slug === 'fashion') {
    return (
      <svg {...props}>
        <path d="M8.5 4 4 6.5l2 4 2.5-1V20h7v-10.5l2.5 1 2-4L15.5 4a3.5 3.5 0 0 1-7 0Z" />
      </svg>
    );
  }
  if (slug === 'rumah-tangga') {
    return (
      <svg {...props}>
        <path d="M8 4h8l3 7H5l3-7Z" />
        <path d="M12 11v8" />
        <path d="M8 20h8" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M20 13 13 20l-9-9V4h7l9 9Z" />
      <circle cx="7.5" cy="7.5" r="1.2" />
    </svg>
  );
}

export function CategoryHighlights() {
  const { data: categories, isPending, isError, refetch } = useCategories();

  return (
    <section aria-labelledby="home-categories" className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-body text-sm font-medium text-ink-muted">Kategori</p>
          <h2 id="home-categories" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Belanja sesuai kategori
          </h2>
        </div>
        <Link href="/catalog" className={buttonClasses('secondary')}>
          Lihat katalog
        </Link>
      </div>

      {isPending ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Memuat kategori...</span>
          <div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-64 w-full rounded-card" />
            ))}
          </div>
        </div>
      ) : null}

      {isError ? (
        <Alert
          title="Kategori tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void refetch()}>
              Coba Lagi
            </Button>
          }
        >
          Periksa koneksi internet Anda, lalu coba lagi.
        </Alert>
      ) : null}

      {categories && categories.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-subtle p-8 text-center text-sm text-ink-soft">
          Belum ada kategori untuk ditampilkan.
        </div>
      ) : null}

      {categories && categories.length > 0 ? (
        <ul role="list" className="grid gap-4 sm:grid-cols-3">
          {categories.map((category) => {
            const image = CATEGORY_IMAGES[category.slug];
            return (
              <li key={category.id}>
                <Link
                  href={`/catalog?category=${encodeURIComponent(category.slug)}`}
                  className={cn(
                    'group flex h-full flex-col overflow-hidden rounded-card border border-line bg-subtle motion-safe:transition-colors hover:bg-sand',
                    focusRing,
                  )}
                >
                  <div className="relative aspect-[4/3] w-full">
                    {image ? (
                      <Image
                        src={image}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 33vw, 100vw"
                        className="object-contain p-5 motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-ink-muted">
                        <CategoryIcon slug={category.slug} className="size-12" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 p-5 pt-1">
                    <div>
                      <h3 className="font-display text-lg font-semibold tracking-tight text-ink">{category.name}</h3>
                      <p className="font-body text-sm text-ink-muted">Lihat produk</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink motion-safe:transition-colors group-hover:bg-espresso group-hover:text-espresso-ink"
                    >
                      <CategoryIcon slug={category.slug} className="size-5" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
