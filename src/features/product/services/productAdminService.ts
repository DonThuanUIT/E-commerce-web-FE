import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import type {
  CreateProductCommand,
  ProductAdminDetail,
} from '../types/productAdmin';

/** Admin writes sent with the staff session, including its one-time token refresh. */
export const productAdminService = {
  /**
   * Creates a DRAFT product with its gallery and active variants.
   * @param {CreateProductCommand} command - Validated payload, sent unchanged.
   * @returns {Promise<ProductAdminDetail>} Saved DRAFT detail from the 201 envelope.
   * @throws {ApiRequestError} Normalized HTTP, network or server-envelope failure.
   * @throws {Error} Successful response with missing data or an invalid envelope.
   */
  async createProduct(
    command: CreateProductCommand,
  ): Promise<ProductAdminDetail> {
    const response = await staffAxios.post<ApiResponse<ProductAdminDetail>>(
      '/v1/admin/products',
      command,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to create product');
  },

  /**
   * Publishes an existing DRAFT with no request body and no automatic retry.
   * @param {string} id - Persisted product UUID returned by creation.
   * @returns {Promise<ProductAdminDetail>} Saved ACTIVE detail from the 200 envelope.
   * @throws {ApiRequestError} Normalized HTTP, network or server-envelope failure.
   * @throws {Error} Successful response with missing data or an invalid envelope.
   */
  async publishProduct(id: string): Promise<ProductAdminDetail> {
    const response = await staffAxios.post<ApiResponse<ProductAdminDetail>>(
      `/v1/admin/products/${encodeURIComponent(id)}/publish`,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to publish product');
  },
};
