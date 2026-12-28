import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { orderKeys } from '../../order/hooks/useOrders';
import { returnService } from '../services/returnService';
import type { OrderDetail } from '../../order/types/orderType';
import type { CreateReturnRequestPayload } from '../types/returnType';
import { sumClaimedByReturns } from '../utils/returnValidation';

const EXCLUDED_RETURN_STATUSES = new Set(['REJECTED', 'CANCELLED']);

export const returnKeys = {
  all: ['returns'] as const,
  list: () => [...returnKeys.all, 'list'] as const,
  detail: (returnId: string) =>
    [...returnKeys.all, 'detail', returnId] as const,
};

export function useMyReturnRequests() {
  return useQuery({
    queryKey: returnKeys.list(),
    queryFn: ({ signal }) => returnService.getMyReturnRequests(signal),
    staleTime: 1000 * 30,
    retry: 1,
  });
}

/**
 * What the order's active or completed return requests already take up (mirroring BE
 * ReturnServiceImpl): units per order item, and money out of the net paid amount.
 */
export function useOrderEarlierReturns(order: OrderDetail) {
  const { data: myReturns = [] } = useMyReturnRequests();
  const activeReturnIds = myReturns
    .filter(
      (req) =>
        req.orderId === order.id &&
        !EXCLUDED_RETURN_STATUSES.has(req.status.toUpperCase()),
    )
    .map((req) => req.id);

  const detailQueries = useQueries({
    queries: activeReturnIds.map((id) => ({
      queryKey: returnKeys.detail(id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        returnService.getMyReturnRequestDetail(id, signal),
      staleTime: 1000 * 30,
      retry: 1,
    })),
  });

  const requests = detailQueries.flatMap((query) => query.data ?? []);
  const returnedQtyByItemId: Record<string, number> = {};
  for (const request of requests) {
    for (const item of request.items) {
      returnedQtyByItemId[item.orderItemId] =
        (returnedQtyByItemId[item.orderItemId] ?? 0) + item.quantity;
    }
  }

  return {
    returnedQtyByItemId,
    claimedAmount: sumClaimedByReturns(requests, order.pricing),
  };
}

export function useReturnRequestDetail(returnId: string | null) {
  return useQuery({
    queryKey: returnKeys.detail(returnId || ''),
    queryFn: ({ signal }) =>
      returnService.getMyReturnRequestDetail(returnId!, signal),
    enabled: Boolean(returnId),
    staleTime: 1000 * 30,
    retry: 1,
  });
}

export function useCreateReturnRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateReturnRequestPayload) =>
      returnService.createReturnRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: returnKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}
