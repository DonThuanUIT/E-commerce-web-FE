import { msg } from '../../../shared/i18n/language.ts';
import type { AxiosInstance } from 'axios';
import type { ApiResponse } from '../../../shared/types/apiType.ts';
import type {
  AdminCategory,
  AdminCategoryNode,
  CategoryReorderItem,
  CategoryUpsertPayload,
} from '../types/adminCategoryType.ts';

const BASE_PATH = '/v1/admin/categories';

/**
 * Reads the payload of a successful CNWeb envelope.
 *
 * @param {ApiResponse<T>} body - Response envelope.
 * @param {string} fallback - Message used when the envelope has no error message.
 * @returns {T} The successful payload.
 * @throws {Error} When the envelope reports failure or carries no data.
 */
function unwrap<T>(body: ApiResponse<T> | undefined, fallback: string): T {
  if (body?.success && body.data) {
    return body.data;
  }
  throw new Error((body && !body.success && body.error?.message) || fallback);
}

/**
 * Checks an envelope for endpoints whose successful payload is null.
 *
 * @param {ApiResponse<null>} body - Response envelope.
 * @param {string} fallback - Message used when the envelope has no error message.
 * @throws {Error} When the envelope reports failure.
 */
function ensureSuccess(
  body: ApiResponse<null> | undefined,
  fallback: string,
): void {
  if (body?.success) {
    return;
  }
  throw new Error((body && !body.success && body.error?.message) || fallback);
}

/**
 * Creates the admin category API (`/api/v1/admin/categories`, US-30) on the given client.
 *
 * Callers pass `staffAxios` so requests carry the staff token and failures are
 * normalized into `ApiRequestError`. Reads need `category:read` or a product
 * permission; writes need `category:write`.
 *
 * @param {AxiosInstance} client - Authenticated staff HTTP client.
 * @returns Service methods for the category tree and its changes.
 */
export function createAdminCategoryService(client: AxiosInstance) {
  return {
    /**
     * Loads every category, hidden ones included, as a tree sorted by display order.
     *
     * @param {AbortSignal} [signal] - Cancels the request when the query is dropped.
     * @returns {Promise<AdminCategoryNode[]>} Root categories with nested children.
     */
    async getTree(signal?: AbortSignal): Promise<AdminCategoryNode[]> {
      const response = await client.get<ApiResponse<AdminCategoryNode[]>>(
        `${BASE_PATH}/tree`,
        { signal },
      );
      return unwrap(response.data, msg('Could not load categories'));
    },

    /**
     * Creates a root category, or a child one when `parentId` is set.
     *
     * @param {CategoryUpsertPayload} payload - New category details.
     * @returns {Promise<AdminCategory>} The saved category.
     */
    async createCategory(
      payload: CategoryUpsertPayload,
    ): Promise<AdminCategory> {
      const response = await client.post<ApiResponse<AdminCategory>>(
        BASE_PATH,
        payload,
      );
      return unwrap(response.data, msg('Could not create category'));
    },

    /**
     * Replaces a category's details; the server rejects moves under its own subtree.
     *
     * @param {string} id - Category to update.
     * @param {CategoryUpsertPayload} payload - Complete category details.
     * @returns {Promise<AdminCategory>} The saved category.
     */
    async updateCategory(
      id: string,
      payload: CategoryUpsertPayload,
    ): Promise<AdminCategory> {
      const response = await client.put<ApiResponse<AdminCategory>>(
        `${BASE_PATH}/${encodeURIComponent(id)}`,
        payload,
      );
      return unwrap(response.data, msg('Could not update category'));
    },

    /**
     * Shows or hides a category on the storefront.
     *
     * @param {string} id - Category to change.
     * @param {boolean} isActive - Whether customers can see it.
     * @returns {Promise<AdminCategory>} The category after the change.
     */
    async setStatus(id: string, isActive: boolean): Promise<AdminCategory> {
      const response = await client.patch<ApiResponse<AdminCategory>>(
        `${BASE_PATH}/${encodeURIComponent(id)}/status`,
        null,
        { params: { isActive } },
      );
      return unwrap(response.data, msg('Could not change category status'));
    },

    /**
     * Saves new display orders for several categories in one transaction.
     *
     * @param {CategoryReorderItem[]} items - Categories and their new sort orders.
     */
    async reorder(items: CategoryReorderItem[]): Promise<void> {
      const response = await client.patch<ApiResponse<null>>(
        `${BASE_PATH}/reorder`,
        { items },
      );
      ensureSuccess(response.data, msg('Could not reorder categories'));
    },

    /**
     * Soft deletes a category; the server refuses one with children or active products.
     *
     * @param {string} id - Category to delete.
     */
    async deleteCategory(id: string): Promise<void> {
      const response = await client.delete<ApiResponse<null>>(
        `${BASE_PATH}/${encodeURIComponent(id)}`,
      );
      ensureSuccess(response.data, msg('Could not delete category'));
    },
  };
}

export type AdminCategoryService = ReturnType<
  typeof createAdminCategoryService
>;
