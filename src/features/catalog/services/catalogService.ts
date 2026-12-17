import { axiosInstance } from '../../../config/axios';
import type { ApiResponse, PageResponse } from '../../../shared/types/apiType';
import type {
  CatalogQueryParams,
  CategoryTreeNode,
  ProductFilterOptions,
  ProductSummary,
} from '../types/catalogType';
import { buildCatalogQueryString } from '../utils/catalogQuery';

export { buildCatalogQueryString };

export const catalogService = {
  async getCategoryTree(signal?: AbortSignal): Promise<CategoryTreeNode[]> {
    const response = await axiosInstance.get<ApiResponse<CategoryTreeNode[]>>(
      '/v1/categories/tree',
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải danh mục sản phẩm',
    );
  },

  async getCategoryBySlug(
    slug: string,
    signal?: AbortSignal,
  ): Promise<CategoryTreeNode> {
    const response = await axiosInstance.get<ApiResponse<CategoryTreeNode>>(
      `/v1/categories/${encodeURIComponent(slug)}`,
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không tìm thấy thông tin danh mục',
    );
  },

  async getProducts(
    params: CatalogQueryParams = {},
    signal?: AbortSignal,
  ): Promise<PageResponse<ProductSummary>> {
    const query = buildCatalogQueryString(params);
    const url = query ? `/v1/products?${query}` : '/v1/products';
    const response = await axiosInstance.get<
      ApiResponse<PageResponse<ProductSummary>>
    >(url, { signal });

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải danh sách sản phẩm',
    );
  },

  async getCategoryProducts(
    slug: string,
    params: CatalogQueryParams = {},
    signal?: AbortSignal,
  ): Promise<PageResponse<ProductSummary>> {
    const query = buildCatalogQueryString(params);
    const base = `/v1/categories/${encodeURIComponent(slug)}/products`;
    const url = query ? `${base}?${query}` : base;
    const response = await axiosInstance.get<
      ApiResponse<PageResponse<ProductSummary>>
    >(url, { signal });

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message ||
        'Không thể tải danh sách sản phẩm theo danh mục',
    );
  },

  async getCategoryFilters(
    slug: string,
    signal?: AbortSignal,
  ): Promise<ProductFilterOptions> {
    const response = await axiosInstance.get<ApiResponse<ProductFilterOptions>>(
      `/v1/categories/${encodeURIComponent(slug)}/filters`,
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải bộ lọc danh mục',
    );
  },
};
