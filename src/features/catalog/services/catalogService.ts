import { msg } from '../../../shared/i18n/language.ts';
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
      response.data?.error?.message || msg('Could not load categories'),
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

    throw new Error(response.data?.error?.message || msg('Category not found'));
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
      response.data?.error?.message || msg('Could not load products'),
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
      response.data?.error?.message || msg('Could not load products'),
    );
  },

  /** Filter choices of one category, or of the whole catalog without a slug. */
  async getFilterOptions(
    slug: string | undefined,
    signal?: AbortSignal,
  ): Promise<ProductFilterOptions> {
    const response = await axiosInstance.get<ApiResponse<ProductFilterOptions>>(
      slug
        ? `/v1/categories/${encodeURIComponent(slug)}/filters`
        : '/v1/products/filters',
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load filters'),
    );
  },
};
