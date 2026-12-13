import { useQuery } from '@tanstack/react-query';
import { adminCustomerService } from '../services/adminCustomerService';
import type { AdminCustomerQueryParams } from '../types/adminCustomerType';

export const adminCustomerKeys = {
  all: ['admin-customers'] as const,
  lists: () => [...adminCustomerKeys.all, 'list'] as const,
  list: (params: AdminCustomerQueryParams) =>
    [...adminCustomerKeys.lists(), params] as const,
  stats: () => [...adminCustomerKeys.all, 'stats'] as const,
  details: () => [...adminCustomerKeys.all, 'detail'] as const,
  detail: (customerId: string) =>
    [...adminCustomerKeys.details(), customerId] as const,
};

export function useAdminCustomers(
  params: AdminCustomerQueryParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: adminCustomerKeys.list(params),
    queryFn: ({ signal }) => adminCustomerService.getCustomers(params, signal),
    enabled,
    staleTime: 1000 * 30,
  });
}

export function useAdminCustomerStats(enabled = true) {
  return useQuery({
    queryKey: adminCustomerKeys.stats(),
    queryFn: ({ signal }) => adminCustomerService.getStats(signal),
    enabled,
    staleTime: 1000 * 30,
  });
}

export function useAdminCustomerDetail(customerId: string | undefined) {
  return useQuery({
    queryKey: adminCustomerKeys.detail(customerId || ''),
    queryFn: ({ signal }) =>
      adminCustomerService.getCustomerDetail(customerId!, signal),
    enabled: Boolean(customerId),
    staleTime: 1000 * 30,
  });
}
