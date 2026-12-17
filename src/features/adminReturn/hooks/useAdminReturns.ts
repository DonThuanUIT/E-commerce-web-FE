import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { adminOrderKeys } from '../../adminOrder/hooks/useAdminOrders';
import { adminReturnService } from '../services/adminReturnService';
import type { AdminReturnQuery } from '../types/adminReturnType';

export const adminReturnKeys = {
  all: ['admin-returns'] as const,
  lists: () => [...adminReturnKeys.all, 'list'] as const,
  list: (query: AdminReturnQuery) =>
    [...adminReturnKeys.lists(), query] as const,
  detail: (returnId: string) =>
    [...adminReturnKeys.all, 'detail', returnId] as const,
};

export function useAdminReturns(query: AdminReturnQuery) {
  return useQuery({
    queryKey: adminReturnKeys.list(query),
    queryFn: ({ signal }) => adminReturnService.getReturns(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  });
}

export function useAdminReturn(returnId: string) {
  return useQuery({
    queryKey: adminReturnKeys.detail(returnId),
    queryFn: ({ signal }) => adminReturnService.getReturn(returnId, signal),
    staleTime: 1000 * 30,
  });
}

/** Runs a staff action; a 409 means someone else moved the request on, so everything is reloaded. */
export function useProcessReturn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminReturnService.process,
    onSuccess: async (detail) => {
      const detailKey = adminReturnKeys.detail(detail.request.id);
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, detail);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminReturnKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: adminOrderKeys.all }),
      ]);
    },
    onError: async (error) => {
      if (error instanceof ApiRequestError && error.status === 409) {
        await queryClient.invalidateQueries({ queryKey: adminReturnKeys.all });
      }
    },
  });
}
