import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { orderKeys } from '../../order/hooks/useOrders';
import { returnService } from '../services/returnService';
import type { CreateReturnRequestPayload } from '../types/returnType';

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
 * Computes how many units of each order item have already been requested for return/exchange
 * in active or completed return requests for the given order (mirroring BE ReturnServiceImpl).
 */
export function useOrderReturnedQuantities(orderId: string | undefined) {
  const { data: myReturns = [] } = useMyReturnRequests();
  const activeReturnIds = orderId
    ? myReturns
        .filter(
          (req) =>
            req.orderId === orderId &&
            !EXCLUDED_RETURN_STATUSES.has(req.status.toUpperCase()),
        )
        .map((req) => req.id)
    : [];

  const detailQueries = useQueries({
    queries: activeReturnIds.map((id) => ({
      queryKey: returnKeys.detail(id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        returnService.getMyReturnRequestDetail(id, signal),
      staleTime: 1000 * 30,
      retry: 1,
    })),
  });

  const returnedQtyByItemId: Record<string, number> = {};
  for (const query of detailQueries) {
    if (!query.data) continue;
    for (const item of query.data.items) {
      returnedQtyByItemId[item.orderItemId] =
        (returnedQtyByItemId[item.orderItemId] ?? 0) + item.quantity;
    }
  }

  return returnedQtyByItemId;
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
