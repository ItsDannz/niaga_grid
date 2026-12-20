import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export interface ProductReview {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewListResponse {
  data: ProductReview[];
  summary: {
    average: number;
    count: number;
  };
}

export interface ReviewEligibility {
  hasPurchased: boolean;
  alreadyReviewed: boolean;
  canReview: boolean;
}

export interface CreateReviewInput {
  slug: string;
  rating: number;
  comment: string;
}

export const reviewKeys = {
  all: ['reviews'] as const,
  list: (slug: string) => ['reviews', 'list', slug] as const,
  eligibility: (slug: string) => ['reviews', 'eligibility', slug] as const,
};

export function fetchProductReviews(slug: string): Promise<ReviewListResponse> {
  return apiFetch<ReviewListResponse>(`/products/${encodeURIComponent(slug)}/reviews`);
}

export function fetchReviewEligibility(slug: string): Promise<ReviewEligibility> {
  return apiFetch<ReviewEligibility>(`/products/${encodeURIComponent(slug)}/reviews/eligibility`);
}

export function createReview({ slug, rating, comment }: CreateReviewInput): Promise<ProductReview> {
  return apiFetch<ProductReview>(`/products/${encodeURIComponent(slug)}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ rating, comment }),
  });
}

export function useProductReviews(slug: string | undefined) {
  return useQuery({
    queryKey: reviewKeys.list(slug ?? ''),
    queryFn: () => fetchProductReviews(slug as string),
    enabled: Boolean(slug),
  });
}

export function useReviewEligibility(slug: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: reviewKeys.eligibility(slug ?? ''),
    queryFn: () => fetchReviewEligibility(slug as string),
    enabled: Boolean(slug) && enabled,
  });
}

export function useCreateReview(slug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { rating: number; comment: string }) => createReview({ slug: slug ?? '', ...input }),
    onSuccess: () => {
      if (!slug) return;
      void queryClient.invalidateQueries({ queryKey: reviewKeys.list(slug) });
      void queryClient.invalidateQueries({ queryKey: reviewKeys.eligibility(slug) });
    },
  });
}
