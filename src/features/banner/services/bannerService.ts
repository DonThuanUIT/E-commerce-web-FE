import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { PublicBanner } from '../types/bannerType';

/**
 * Public Storefront Banner API Service (`/api/v1/banners`, US-48).
 */
export const bannerService = {
  async getActiveBanners(signal?: AbortSignal): Promise<PublicBanner[]> {
    const response = await axiosInstance.get<ApiResponse<PublicBanner[]>>(
      '/v1/banners/active',
      { signal },
    );
    if (response.data?.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not load banners'),
    );
  },
};
