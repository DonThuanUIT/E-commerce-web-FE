import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { orderService } from '../services/orderService';

const orderOwner = () =>
  customerTokenStorage.getCustomerProfile()?.id ?? 'signed-in';
export const orderKeys = {
  list: () => ['orders', orderOwner(), 'list'] as const,
  detail: (id: string) => ['orders', orderOwner(), 'detail', id] as const,
};

export function useOrders() {
  return useQuery({
    queryKey: orderKeys.list(),
    queryFn: ({ signal }) => orderService.list(signal),
  });
}

export function useOrderDetail(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: ({ signal }) => orderService.detail(id, signal),
    enabled: Boolean(id),
  });
}

export function useCancelOrder(id: string) {
  const queryClient = useQueryClient();
  const detailKey = orderKeys.detail(id);
  const listKey = orderKeys.list();

  return useMutation({
    mutationFn: (reason: string) => orderService.cancel(id, reason),
    onSuccess: async (order) => {
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
      queryClient.setQueryData(detailKey, order);
      await queryClient.invalidateQueries({ queryKey: listKey, exact: true });
    },
  });
}
