import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { adminReportService } from '../services/adminReportService';
import type { SalesReportQueryParams } from '../types/adminReportType';

export function useAdminSalesReport(
  params: SalesReportQueryParams,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      'admin-sales-report',
      params.fromDate || '',
      params.toDate || '',
      params.reportType || 'OVERVIEW',
    ],
    queryFn: ({ signal }) => adminReportService.getSalesReport(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useRefreshSalesStats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Pick<SalesReportQueryParams, 'fromDate' | 'toDate'>) =>
      adminReportService.refreshSalesStats(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sales-report'] });
    },
  });
}
