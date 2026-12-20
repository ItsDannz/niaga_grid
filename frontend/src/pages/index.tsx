import { useEffect, useRef, useState, type FormEvent } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { CategoryHighlights } from '@/components/home/CategoryHighlights';
import { NewArrivals } from '@/components/home/NewArrivals';
import { ValueProps } from '@/components/home/ValueProps';
import { AppLayout } from '@/components/layout/AppLayout';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

function SessionErrorNotice() {
  const { status, retrySession } = useAuth();

  if (status !== 'error') return null;

  return (
    <Alert
      title="Sesi tidak dapat diperiksa"
      action={
        <Button variant="secondary" onClick={retrySession}>
          Coba Lagi
        </Button>
      }
    >
      Periksa koneksi internet Anda, lalu coba lagi.
    </Alert>
  );
}

const POPULAR_SEARCHES = ['Headphone', 'Lampu Meja', 'Kemeja Flanel', 'Rak Serbaguna'];

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!suggestionsOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSuggestionsOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSuggestionsOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [suggestionsOpen]);

  function goToCatalog(term: string) {
    setSuggestionsOpen(false);
    void router.push(term ? `/catalog?q=${encodeURIComponent(term)}` : '/catalog');
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    goToCatalog(search.trim());
  }

  return (
    <AppLayout variant="workspace" width="home">
      <Head>
        <title>Beranda | NiagaGrid</title>
      </Head>

      <div className="flex flex-1 flex-col px-2">
        <section
          aria-labelledby="home-hero"
          className="flex min-h-[calc(100dvh-5rem)] flex-1 flex-col overflow-hidden rounded-hero bg-subtle"
        >
          <form
            role="search"
            onSubmit={handleSearch}
            className="mx-auto mt-6 w-full max-w-xl px-6 sm:mt-8 sm:px-10"
          >
            <div ref={searchRef} className="relative">
              <label htmlFor="home-search" className="sr-only">
                Cari produk
              </label>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id="home-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onFocus={() => setSuggestionsOpen(true)}
                onClick={() => setSuggestionsOpen(true)}
                role="combobox"
                aria-expanded={suggestionsOpen}
                aria-controls="home-search-suggestions"
                aria-autocomplete="list"
                placeholder="Cari produk, kategori, atau kebutuhan..."
                className="h-12 w-full rounded-control border border-field bg-canvas pl-12 pr-24 font-body text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-subtle sm:text-base"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 inline-flex h-9 -translate-y-1/2 items-center justify-center rounded-control bg-brand px-5 font-body text-sm font-medium text-espresso-ink motion-safe:transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                Cari
              </button>

              {suggestionsOpen ? (
                <div
                  id="home-search-suggestions"
                  aria-label="Pencarian populer"
                  className="absolute inset-x-0 top-full z-20 mt-2 rounded-card border border-line bg-canvas/65 p-4 backdrop-blur-md"
                >
                  <p className="font-body text-sm font-medium text-ink-muted">Pencarian populer</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => goToCatalog(term)}
                        className="inline-flex min-h-9 items-center justify-center rounded-badge border border-line bg-canvas px-4 font-body text-sm text-ink motion-safe:transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </form>

          <div className="mx-auto grid w-full max-w-[90rem] flex-1 items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8 lg:px-14 lg:py-16">
            <div className="mx-auto w-full max-w-xl space-y-6 lg:translate-x-6 xl:translate-x-10">
              <h1
                id="home-hero"
                className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]"
              >
                Belanja tenang
                <span className="block">– untuk setiap kebutuhan</span>
              </h1>
              <p className="max-w-md text-base leading-relaxed text-ink-soft">
                Elektronik, fashion, dan perlengkapan rumah dari penjual terpercaya — rapi dalam satu katalog, dengan
                harga jujur.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link href="/catalog" className={buttonClasses('primary')}>
                  Belanja Sekarang
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 8h12l1 12H5L6 8Z" />
                    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
                  </svg>
                </Link>
              </div>

              <SessionErrorNotice />
            </div>

            <div className="flex items-center justify-center px-2 sm:px-6 lg:px-0">
              <Image
                src="/images/home/home-shopper.png"
                alt="Perempuan tersenyum membawa kantong belanja hitam dan oranye"
                width={794}
                height={1600}
                sizes="(min-width: 1024px) 26rem, (min-width: 640px) 45vw, 65vw"
                className="h-[28rem] w-auto max-w-full select-none sm:h-[34rem] lg:h-[42rem]"
                priority
              />
            </div>
          </div>
        </section>
      </div>

      <div className="mx-auto w-full max-w-[90rem] space-y-14 px-6 py-14 sm:px-10 lg:space-y-20 lg:px-14 lg:py-20">
        <CategoryHighlights />
        <NewArrivals />
        <ValueProps />
      </div>
    </AppLayout>
  );
}
