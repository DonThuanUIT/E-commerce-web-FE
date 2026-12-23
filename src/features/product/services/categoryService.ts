import { msg } from '../../../shared/i18n/language.ts';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { CategoryTreeResponse } from '../types/category';

/** Staff-authenticated category lookup for the product creation form. */
export const categoryService = {
  /**
   * Loads the full, unpaginated admin tree, retaining inactive nodes and ordering.
   * @param {AbortSignal} [signal] - Cancels an obsolete query when supplied.
   * @returns {Promise<CategoryTreeResponse[]>} Root nodes, possibly empty.
   * @throws {ApiRequestError} Normalized HTTP, network or server-envelope failure.
   * @throws {CanceledError} Cancellation preserved by the shared interceptor.
   * @throws {Error} Successful response with missing data or an invalid envelope.
   */
  async getAdminCategoryTree(
    signal?: AbortSignal,
  ): Promise<CategoryTreeResponse[]> {
    const response = await staffAxios.get<ApiResponse<CategoryTreeResponse[]>>(
      '/v1/admin/categories/tree',
      { signal },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to load categories'));
  },
};
