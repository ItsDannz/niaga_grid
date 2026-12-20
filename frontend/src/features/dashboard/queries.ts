import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { DashboardSummary, TrendRange, TrendResponse } from './types';

export const dashboardKeys = {
  summary: ['dashboard-summary'] as const,
  trend: (range: TrendRange) => ['dashboard-trend', range] as const,
};

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>('/seller/dashboard');
}

export function dashboardTrendPath(range: TrendRange): string {
  return `/seller/dashboard/trend?range=${range}`;
}

export function fetchDashboardTrend(range: TrendRange): Promise<TrendResponse> {
  return apiFetch<TrendResponse>(dashboardTrendPath(range));
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary,
    queryFn: fetchDashboardSummary,
  });
}

export function useDashboardTrend(range: TrendRange) {
  return useQuery({
    queryKey: dashboardKeys.trend(range),
    queryFn: () => fetchDashboardTrend(range),

    placeholderData: keepPreviousData,
  });
}
