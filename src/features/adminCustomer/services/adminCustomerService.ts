import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import type {
  AdminCustomerDetail,
  AdminCustomerPageResponse,
  AdminCustomerQueryParams,
  AdminCustomerStats,
} from '../types/adminCustomerType';
import { buildAdminCustomerQueryParams } from '../utils/adminCustomerQuery';

/**
 * Administrative Customer Lookup & CRM API Service (`/api/v1/admin/customers`, US-38).
 */
export const adminCustomerService = {
  async getCustomers(
    params: AdminCustomerQueryParams = {},
    signal?: AbortSignal,
  ): Promise<AdminCustomerPageResponse> {
    const response = await staffAxios.get<
      ApiResponse<AdminCustomerPageResponse>
    >('/v1/admin/customers', {
      params: buildAdminCustomerQueryParams(params),
      signal,
    });

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load customers'),
    );
  },

  async getStats(signal?: AbortSignal): Promise<AdminCustomerStats> {
    const response = await staffAxios.get<ApiResponse<AdminCustomerStats>>(
      '/v1/admin/customers/stats',
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load statistics'),
    );
  },

  async getCustomerDetail(
    customerId: string,
    signal?: AbortSignal,
  ): Promise<AdminCustomerDetail> {
    const response = await staffAxios.get<ApiResponse<AdminCustomerDetail>>(
      `/v1/admin/customers/${encodeURIComponent(customerId)}`,
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load customer'),
    );
  },
};
