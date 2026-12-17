import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orderKeys } from '../../order/hooks/useOrders';
import { returnService } from '../services/returnService';
import type { CreateReturnRequestPayload } from '../types/returnType';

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
