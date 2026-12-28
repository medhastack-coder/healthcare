import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useBranchId } from '@/stores/branch-store';
import { dashboardApi, type RevenueRange } from './api';

export function useDashboardSummary() {
  const branchId = useBranchId();
  return useQuery({ queryKey: ['dashboard', 'summary', branchId], queryFn: () => dashboardApi.summary(branchId) });
}

export function useRevenue(range: RevenueRange) {
  return useQuery({ queryKey: ['analytics', 'revenue', range], queryFn: () => dashboardApi.revenue(range), placeholderData: keepPreviousData });
}
