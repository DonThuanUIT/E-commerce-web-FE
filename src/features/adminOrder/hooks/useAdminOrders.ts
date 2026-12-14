import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { adminOrderService } from '../services/adminOrderService';
import type { AdminOrderQueryParams } from '../types/adminOrderType';

export const adminOrderKeys = {
  all: ['admin-orders'] as const,
  lists: () => [...adminOrderKeys.all, 'list'] as const,
  list: (params: AdminOrderQueryParams) =>
    [...adminOrderKeys.lists(), params] as const,
  details: () => [...adminOrderKeys.all, 'detail'] as const,
  detail: (orderId: string) => [...adminOrderKeys.details(), orderId] as const,
};

export function useAdminOrders(
  params: AdminOrderQueryParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: adminOrderKeys.list(params),
    queryFn: ({ signal }) => adminOrderService.getOrders(params, signal),
    enabled,
    staleTime: 1000 * 30,
  });
}

export function useAdminOrderDetail(orderId: string | undefined) {
  return useQuery({
    queryKey: adminOrderKeys.detail(orderId || ''),
    queryFn: ({ signal }) => adminOrderService.getOrderDetail(orderId!, signal),
    enabled: Boolean(orderId),
    staleTime: 1000 * 30,
  });
}

export function useAdminOrderTransition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminOrderService.transitionOrder,
    onSuccess: async (order) => {
      const detailKey = adminOrderKeys.detail(order.id);
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, order);
      await queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists() });
    },
    onError: async (error, { orderId }) => {
      if (error instanceof ApiRequestError && error.status === 409) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: adminOrderKeys.detail(orderId),
          }),
          queryClient.invalidateQueries({ queryKey: adminOrderKeys.lists() }),
        ]);
      }
    },
  });
}
