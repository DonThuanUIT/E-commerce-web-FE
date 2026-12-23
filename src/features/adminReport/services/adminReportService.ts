import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import type {
  SalesReportQueryParams,
  SalesReportResponse,
  SalesStatsRefreshResult,
} from '../types/adminReportType';
import { buildSalesReportQueryParams } from '../utils/adminReportHelpers';

/**
 * Administrative Sales Report API Service (`/api/v1/admin/reports`, US-41).
 */
export const adminReportService = {
  async getSalesReport(
    params: SalesReportQueryParams = {},
    signal?: AbortSignal,
  ): Promise<SalesReportResponse> {
    const response = await staffAxios.get<ApiResponse<SalesReportResponse>>(
      '/v1/admin/reports/sales',
      {
        params: buildSalesReportQueryParams(params),
        signal,
      },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load sales report'),
    );
  },

  async refreshSalesStats(
    params: Pick<SalesReportQueryParams, 'fromDate' | 'toDate'> = {},
  ): Promise<SalesStatsRefreshResult> {
    const query = buildSalesReportQueryParams(params);
    const response = await staffAxios.post<
      ApiResponse<SalesStatsRefreshResult>
    >('/v1/admin/reports/sales/refresh', null, {
      params: query,
    });

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not sync sales report'),
    );
  },
};
