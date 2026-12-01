import { useQuery } from '@tanstack/react-query';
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
