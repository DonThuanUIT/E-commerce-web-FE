import { onlineManager, QueryClient } from '@tanstack/react-query';

/**
 * Global QueryClient instance configured for caching and server state synchronization.
 *
 * Configured with 5-minute staleTime to avoid unnecessary refetches when navigating.
 *
 * Queries also run offline: a paused query is neither loading nor failed, so pages
 * would report an empty list or a missing product instead of a lost connection.
 * Data that is already loaded stays on screen and is refreshed after reconnecting.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
      networkMode: 'always',
      refetchOnMount: () => onlineManager.isOnline(),
      // 'always' turns this off by default.
      refetchOnReconnect: true,
    },
  },
});
