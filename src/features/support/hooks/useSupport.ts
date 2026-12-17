import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { supportService } from '../services/supportService';

const THREAD_REFRESH_MS = 30_000;

export const supportKeys = {
  all: ['support'] as const,
  lists: () => [...supportKeys.all, 'list'] as const,
  list: (page: number) => [...supportKeys.lists(), page] as const,
  detail: (ticketId: string) =>
    [...supportKeys.all, 'detail', ticketId] as const,
};

export function useMySupportTickets(page: number) {
  return useQuery({
    queryKey: supportKeys.list(page),
    queryFn: ({ signal }) => supportService.getMyTickets(page, signal),
    placeholderData: keepPreviousData,
    retry: 1,
  });
}

export function useMySupportTicket(ticketId: string) {
  return useQuery({
    queryKey: supportKeys.detail(ticketId),
    queryFn: ({ signal }) => supportService.getMyTicket(ticketId, signal),
    refetchInterval: THREAD_REFRESH_MS,
    retry: 1,
  });
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: supportService.createTicket,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: supportKeys.lists() }),
  });
}

export function useSendSupportMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: supportService.sendMessage,
    onSuccess: async (detail) => {
      const detailKey = supportKeys.detail(detail.ticket.id);
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, detail);
      await queryClient.invalidateQueries({ queryKey: supportKeys.lists() });
    },
    onError: (_error, { ticketId }) =>
      queryClient.invalidateQueries({ queryKey: supportKeys.detail(ticketId) }),
  });
}
