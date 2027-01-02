import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { adminBannerService } from '../services/adminBannerService';
import type {
  AdminBannerQueryParams,
  BannerUpsertPayload,
} from '../../banner/types/bannerType';

export function useAdminBanners(params: AdminBannerQueryParams) {
  return useQuery({
    queryKey: [
      'admin-banners',
      params.status || 'ALL',
      params.keyword || '',
      params.page ?? 0,
      params.size ?? 20,
    ],
    queryFn: ({ signal }) => adminBannerService.getBanners(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useAdminBannerStats() {
  return useQuery({
    queryKey: ['admin-banner-stats'],
    queryFn: ({ signal }) => adminBannerService.getStats(signal),
  });
}

function useBannerMutation<TArgs>(
  mutationFn: (args: TArgs) => Promise<unknown>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      queryClient.invalidateQueries({ queryKey: ['admin-banner-stats'] });
      queryClient.invalidateQueries({ queryKey: ['public-active-banners'] });
    },
  });
}

export function useCreateBanner() {
  return useBannerMutation((payload: BannerUpsertPayload) =>
    adminBannerService.createBanner(payload),
  );
}

export function useUpdateBanner() {
  return useBannerMutation(
    ({
      bannerId,
      payload,
    }: {
      bannerId: string;
      payload: BannerUpsertPayload;
    }) => adminBannerService.updateBanner(bannerId, payload),
  );
}

export function useDisableBanner() {
  return useBannerMutation((bannerId: string) =>
    adminBannerService.disableBanner(bannerId),
  );
}

export function useEnableBanner() {
  return useBannerMutation((bannerId: string) =>
    adminBannerService.enableBanner(bannerId),
  );
}

export function useDeleteBanner() {
  return useBannerMutation((bannerId: string) =>
    adminBannerService.deleteBanner(bannerId),
  );
}
