import { useQuery } from '@tanstack/react-query';
import { bannerService } from '../services/bannerService';

export function useActiveBanners() {
  return useQuery({
    queryKey: ['public-active-banners'],
    queryFn: ({ signal }) => bannerService.getActiveBanners(signal),
    staleTime: 60_000,
    retry: 1,
  });
}
