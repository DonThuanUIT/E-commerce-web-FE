import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import type {
  AdminBanner,
  AdminBannerPageResponse,
  AdminBannerQueryParams,
  AdminBannerStats,
  BannerUpsertPayload,
} from '../../banner/types/bannerType';
import { buildAdminBannerQueryParams } from '../../banner/utils/bannerHelpers';

/**
 * Administrative Homepage Banner Management API Service (`/api/v1/admin/banners`, US-48).
 */
export const adminBannerService = {
  async getBanners(
    params: AdminBannerQueryParams = {},
    signal?: AbortSignal,
  ): Promise<AdminBannerPageResponse> {
    const response = await staffAxios.get<ApiResponse<AdminBannerPageResponse>>(
      '/v1/admin/banners',
      {
        params: buildAdminBannerQueryParams(params),
        signal,
      },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not load banners'),
    );
  },

  async getStats(signal?: AbortSignal): Promise<AdminBannerStats> {
    const response = await staffAxios.get<ApiResponse<AdminBannerStats>>(
      '/v1/admin/banners/stats',
      { signal },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not load banner statistics'),
    );
  },

  async getBanner(
    bannerId: string,
    signal?: AbortSignal,
  ): Promise<AdminBanner> {
    const response = await staffAxios.get<ApiResponse<AdminBanner>>(
      `/v1/admin/banners/${encodeURIComponent(bannerId)}`,
      { signal },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not load banner details'),
    );
  },

  async createBanner(payload: BannerUpsertPayload): Promise<AdminBanner> {
    const response = await staffAxios.post<ApiResponse<AdminBanner>>(
      '/v1/admin/banners',
      payload,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not create banner'),
    );
  },

  async updateBanner(
    bannerId: string,
    payload: BannerUpsertPayload,
  ): Promise<AdminBanner> {
    const response = await staffAxios.put<ApiResponse<AdminBanner>>(
      `/v1/admin/banners/${encodeURIComponent(bannerId)}`,
      payload,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not update banner'),
    );
  },

  async disableBanner(bannerId: string): Promise<AdminBanner> {
    const response = await staffAxios.patch<ApiResponse<AdminBanner>>(
      `/v1/admin/banners/${encodeURIComponent(bannerId)}/disable`,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not disable banner'),
    );
  },

  async enableBanner(bannerId: string): Promise<AdminBanner> {
    const response = await staffAxios.patch<ApiResponse<AdminBanner>>(
      `/v1/admin/banners/${encodeURIComponent(bannerId)}/enable`,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not enable banner'),
    );
  },

  async deleteBanner(bannerId: string): Promise<void> {
    const response = await staffAxios.delete<ApiResponse<void>>(
      `/v1/admin/banners/${encodeURIComponent(bannerId)}`,
    );
    if (!response.data?.success) {
      throw new Error(
        response.data?.error?.message || msg('Could not delete banner'),
      );
    }
  },
};
