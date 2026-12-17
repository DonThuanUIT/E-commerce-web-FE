import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { adminSupportService } from '../services/adminSupportService';
import type { AdminSupportQuery } from '../types/adminSupportType';

const REFRESH_MS = 30_000;

export const adminSupportKeys = {
  all: ['admin-support'] as const,
  lists: () => [...adminSupportKeys.all, 'list'] as const,
  list: (query: AdminSupportQuery) =>
    [...adminSupportKeys.lists(), query] as const,
  detail: (ticketId: string) =>
    [...adminSupportKeys.all, 'detail', ticketId] as const,
  assignees: () => [...adminSupportKeys.all, 'assignees'] as const,
};

export function useAdminSupportTickets(query: AdminSupportQuery) {
  return useQuery({
    queryKey: adminSupportKeys.list(query),
    queryFn: ({ signal }) => adminSupportService.getTickets(query, signal),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useAdminSupportTicket(ticketId: string) {
  return useQuery({
    queryKey: adminSupportKeys.detail(ticketId),
    queryFn: ({ signal }) => adminSupportService.getTicket(ticketId, signal),
    refetchInterval: REFRESH_MS,
  });
}

export function useSupportAssignees() {
  return useQuery({
    queryKey: adminSupportKeys.assignees(),
    queryFn: ({ signal }) => adminSupportService.getAssignees(signal),
    staleTime: 5 * 60_000,
  });
}

/** Runs a staff action; a 409 means the ticket was closed meanwhile, so everything is reloaded. */
export function useProcessSupportTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminSupportService.process,
    onSuccess: async (detail) => {
      const detailKey = adminSupportKeys.detail(detail.ticket.id);
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, detail);
      await queryClient.invalidateQueries({
        queryKey: adminSupportKeys.lists(),
      });
    },
    onError: async (error) => {
      if (error instanceof ApiRequestError && error.status === 409) {
        await queryClient.invalidateQueries({ queryKey: adminSupportKeys.all });
      }
    },
  });
}
