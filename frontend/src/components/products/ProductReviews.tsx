import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormTextarea } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { useCreateReview, useProductReviews, useReviewEligibility } from '@/features/reviews/queries';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span aria-label={`Rating ${rating} dari 5`} className={cn('inline-flex items-center gap-0.5', className)}>
      {Array.from({ length: 5 }).map((_, index) => (
        <svg
          key={index}
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={cn('size-4', index < Math.round(rating) ? 'text-warning' : 'text-line')}
          fill="currentColor"
        >
          <path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9L12 3.5Z" />
        </svg>
      ))}
    </span>
  );
}

function formatReviewDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function ReviewForm({ slug }: { slug: string }) {
  const createReview = useCreateReview(slug);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) {
      setError('Tuliskan pengalaman Anda tentang produk ini.');
      return;
    }
    setError(null);
    try {
      await createReview.mutateAsync({ rating, comment: trimmed });
      toast.success('Ulasan berhasil dikirim. Terima kasih!');
      setComment('');
      setRating(5);
    } catch (caught) {
      const message = caught instanceof Error && caught.message ? caught.message : 'Ulasan gagal dikirim.';
      setError(message);
      toast.error(message);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 rounded-card border border-line bg-surface p-5">
      <div>
        <h3 className="font-display text-lg font-semibold tracking-tight text-ink">Tulis Ulasan</h3>
        <p className="mt-1 text-sm text-ink-soft">Bagikan penilaian Anda untuk membantu pembeli lain.</p>
      </div>
      <fieldset className="space-y-1.5">
        <legend className="font-display text-xs font-medium tracking-tight text-ink-soft">Rating</legend>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Pilih rating 1 sampai 5">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} bintang`}
              onClick={() => setRating(value)}
              className="rounded-full p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={cn('size-7 motion-safe:transition-colors', value <= rating ? 'text-warning' : 'text-line')}
                fill="currentColor"
              >
                <path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9L12 3.5Z" />
              </svg>
            </button>
          ))}
        </div>
      </fieldset>
      <FormTextarea
        id="review-comment"
        label="Ulasan"
        rows={4}
        maxLength={1000}
        placeholder="Ceritakan kualitas produk, kesesuaian dengan deskripsi, dan pengalaman Anda."
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        error={error ?? undefined}
      />
      <Button type="submit" loading={createReview.isPending}>
        Kirim Ulasan
      </Button>
    </form>
  );
}

export function ProductReviews({ slug }: { slug: string }) {
  const { status, user } = useAuth();
  const reviews = useProductReviews(slug);
  const isCustomer = status === 'authenticated' && user?.role === 'CUSTOMER';
  const eligibility = useReviewEligibility(slug, isCustomer);

  return (
    <section aria-labelledby="detail-ulasan" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="detail-ulasan" className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Ulasan Pembeli
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Ulasan hanya dapat ditulis oleh pembeli yang pesanannya sudah berstatus DELIVERED.
          </p>
        </div>
        {reviews.data ? (
          <div className="flex items-center gap-2 rounded-badge bg-subtle px-4 py-2">
            <span className="font-display text-lg font-semibold tabular-nums text-ink">
              {reviews.data.summary.average.toFixed(1)}
            </span>
            <Stars rating={reviews.data.summary.average} />
            <span className="text-xs text-ink-soft">{reviews.data.summary.count} ulasan</span>
          </div>
        ) : null}
      </div>

      {reviews.isPending ? (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Memuat ulasan...</span>
          <Skeleton className="h-24 w-full rounded-card" />
          <Skeleton className="h-24 w-full rounded-card" />
        </div>
      ) : null}

      {reviews.isError ? (
        <Alert
          title="Ulasan tidak dapat dimuat"
          action={
            <Button variant="secondary" onClick={() => void reviews.refetch()}>
              Coba Lagi
            </Button>
          }
        >
          Periksa koneksi internet Anda, lalu coba lagi.
        </Alert>
      ) : null}

      {reviews.data && reviews.data.data.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-subtle p-6 text-center text-sm text-ink-soft">
          Belum ada ulasan untuk produk ini. Jadilah pembeli pertama yang memberi ulasan.
        </div>
      ) : null}

      {reviews.data && reviews.data.data.length > 0 ? (
        <ul role="list" className="space-y-3">
          {reviews.data.data.map((review) => (
            <li key={review.id} className="rounded-card border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-sm font-medium tracking-tight text-ink">{review.customerName}</p>
                  <span className="rounded-badge bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-soft">
                    Pembelian terverifikasi
                  </span>
                </div>
                <p className="text-xs text-ink-muted">{formatReviewDate(review.createdAt)}</p>
              </div>
              <Stars rating={review.rating} className="mt-2" />
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{review.comment}</p>
            </li>
          ))}
        </ul>
      ) : null}

      {isCustomer ? (
        eligibility.isPending ? (
          <Skeleton className="h-24 w-full rounded-card" />
        ) : eligibility.data?.canReview ? (
          <ReviewForm slug={slug} />
        ) : eligibility.data?.alreadyReviewed ? (
          <Alert variant="info" title="Anda sudah memberi ulasan">
            Terima kasih! Ulasan Anda untuk produk ini sudah tampil di daftar di atas.
          </Alert>
        ) : (
          <Alert variant="info" title="Ulasan belum tersedia untuk Anda">
            Ulasan dapat ditulis setelah Anda membeli produk ini dan pesanan berstatus DELIVERED.
          </Alert>
        )
      ) : (
        <p className="text-sm text-ink-muted">Masuk sebagai pembeli untuk menulis ulasan produk ini.</p>
      )}
    </section>
  );
}
