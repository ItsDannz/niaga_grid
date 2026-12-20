import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {

        retry: (failureCount, error) => !(error instanceof ApiError && error.statusCode < 500) && failureCount < 1,
      },
    },
  });
}
