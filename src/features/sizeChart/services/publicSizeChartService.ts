import { msg } from '../../../shared/i18n/language.ts';
import type { AxiosInstance } from 'axios';
import type { ApiResponse } from '../../../shared/types/apiType.ts';
import type { SizeChart } from '../types/sizeChartType.ts';

/**
 * Creates the storefront size chart API on the given client.
 *
 * Guests may call it, unlike the staff-only `sizeChartService`.
 *
 * @param {AxiosInstance} client - Storefront HTTP client.
 * @returns Method reading one size chart.
 */
export function createPublicSizeChartService(client: AxiosInstance) {
  return {
    /**
     * Reads a size chart with its rows in the order staff entered them.
     *
     * @param {string} id - Size chart ID taken from the product detail.
     * @param {AbortSignal} [signal] - Cancels the request when the query is dropped.
     * @returns {Promise<SizeChart>} Chart whose unset measurements are null.
     * @throws {ApiRequestError} Normalized failure, including `SIZE_CHART_NOT_FOUND`.
     * @throws {Error} Successful response without a chart.
     */
    async getSizeChart(id: string, signal?: AbortSignal): Promise<SizeChart> {
      const response = await client.get<ApiResponse<SizeChart>>(
        `/v1/size-charts/${encodeURIComponent(id)}`,
        { signal },
      );
      if (response.data?.success && response.data.data) {
        return response.data.data;
      }
      throw new Error(msg('Invalid size chart response'));
    },
  };
}
