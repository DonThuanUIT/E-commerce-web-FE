import { msg } from '../../../shared/i18n/language.ts';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type { ApiResponse, PageResponse } from '../../../shared/types/apiType';
import type {
  CreateProductCommand,
  ProductAdminDetail,
  ProductAdminQueryParams,
  ProductAdminSummary,
  UpdateProductCommand,
  UpdateProductStatusCommand,
} from '../types/productAdmin';

/** Admin reads and writes sent with the staff session, including its one-time token refresh. */
export const productAdminService = {
  /**
   * Lists non-deleted products of every status, newest first.
   * @param {ProductAdminQueryParams} params - Search and pagination.
   * @param {AbortSignal} [signal] - Cancels an obsolete request.
   * @returns {Promise<PageResponse<ProductAdminSummary>>} Page, possibly empty.
   * @throws {ApiRequestError} Normalized HTTP, network or server-envelope failure.
   * @throws {Error} Successful response with missing data or an invalid envelope.
   */
  async listProducts(
    params: ProductAdminQueryParams,
    signal?: AbortSignal,
  ): Promise<PageResponse<ProductAdminSummary>> {
    const response = await staffAxios.get<
      ApiResponse<PageResponse<ProductAdminSummary>>
    >('/v1/admin/products', { params, signal });
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to load products'));
  },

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
    throw new Error(msg('Failed to create product'));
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
    throw new Error(msg('Failed to publish product'));
  },

  /**
   * Assigns, replaces or clears the size chart of a product of any status.
   * @param {string} id - Product UUID.
   * @param {string | null} sizeChartId - Existing chart UUID, or null to clear it.
   * @returns {Promise<ProductAdminDetail>} Saved detail from the 200 envelope.
   * @throws {ApiRequestError} Normalized failure, including `PRODUCT_NOT_FOUND`
   * and `SIZE_CHART_NOT_FOUND`.
   * @throws {Error} Successful response with missing data or an invalid envelope.
   */
  async updateSizeChart(
    id: string,
    sizeChartId: string | null,
  ): Promise<ProductAdminDetail> {
    const response = await staffAxios.put<ApiResponse<ProductAdminDetail>>(
      `/v1/admin/products/${encodeURIComponent(id)}/size-chart`,
      { sizeChartId },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to update the size chart'));
  },

  async getProduct(
    id: string,
    signal?: AbortSignal,
  ): Promise<ProductAdminDetail> {
    const response = await staffAxios.get<ApiResponse<ProductAdminDetail>>(
      `/v1/admin/products/${encodeURIComponent(id)}`,
      { signal },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to load product details'));
  },

  async updateProduct(
    id: string,
    command: UpdateProductCommand,
  ): Promise<ProductAdminDetail> {
    const response = await staffAxios.put<ApiResponse<ProductAdminDetail>>(
      `/v1/admin/products/${encodeURIComponent(id)}`,
      command,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to update product'));
  },

  async updateProductStatus(
    id: string,
    status: UpdateProductStatusCommand['status'],
  ): Promise<ProductAdminDetail> {
    const response = await staffAxios.patch<ApiResponse<ProductAdminDetail>>(
      `/v1/admin/products/${encodeURIComponent(id)}/status`,
      { status },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to update product status'));
  },

  async deleteProduct(id: string): Promise<void> {
    const response = await staffAxios.delete<ApiResponse<null>>(
      `/v1/admin/products/${encodeURIComponent(id)}`,
    );
    if (response.data?.success) {
      return;
    }
    throw new Error(msg('Failed to delete product'));
  },

  async listAttributes(signal?: AbortSignal): Promise<
    Array<{
      id: string;
      name: string;
      values: Array<{ id: string; value: string; colorHex?: string | null }>;
    }>
  > {
    const response = await staffAxios.get<
      ApiResponse<
        Array<{
          id: string;
          name: string;
          values: Array<{
            id: string;
            value: string;
            colorHex?: string | null;
          }>;
        }>
      >
    >('/v1/admin/products/attributes', { signal });
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to load product attributes'));
  },

  async createAttributeValue(
    attributeId: string,
    payload: { value: string; colorHex?: string | null },
  ): Promise<{ id: string; value: string; colorHex?: string | null }> {
    const response = await staffAxios.post<
      ApiResponse<{ id: string; value: string; colorHex?: string | null }>
    >(
      `/v1/admin/products/attributes/${encodeURIComponent(attributeId)}/values`,
      payload,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to create attribute value'));
  },
};
