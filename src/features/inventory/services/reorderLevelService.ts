import { msg } from '../../../shared/i18n/language.ts';
import type { AxiosInstance } from 'axios';
import type {
  ApiResponse,
  PageResponse,
} from '../../../shared/types/apiType.ts';

/** Reorder level state returned after saving a new threshold. */
export interface InventoryLevel {
  variantId: string;
  onHand: number;
  reserved: number;
  reorderLevel: number;
  belowReorderLevel: boolean;
}

/** Active variant whose on-hand stock is below its reorder level. */
export interface LowStockItem {
  variantId: string;
  sku: string;
  productId: string;
  productName: string;
  options: string | null;
  onHand: number;
  reserved: number;
  reorderLevel: number;
  /** Units missing to reach the reorder level. */
  shortage: number;
}

const BASE_PATH = '/v1/admin/inventory';
export const LOW_STOCK_PAGE_SIZE = 10;

function unwrap<T>(body: ApiResponse<T> | undefined, fallback: string): T {
  if (body?.success && body.data) {
    return body.data;
  }
  throw new Error((body && !body.success && body.error?.message) || fallback);
}

/**
 * Creates the reorder level API (`/api/v1/admin/inventory`, US-34) on the given client.
 *
 * Callers pass `staffAxios` so requests carry the staff token and failures are
 * normalized into `ApiRequestError`. Listing needs `inventory:read` or
 * `inventory:write`; saving a threshold needs `inventory:write`.
 *
 * @param {AxiosInstance} client - Authenticated staff HTTP client.
 * @returns Service methods for low-stock alerts and reorder levels.
 */
export function createReorderLevelService(client: AxiosInstance) {
  return {
    /**
     * Lists variants below their reorder level, largest shortage first.
     *
     * @param {number} page - Zero-based page index.
     * @param {AbortSignal} [signal] - Cancels the request when the query is dropped.
     * @returns {Promise<PageResponse<LowStockItem>>} One page of low-stock variants.
     */
    async listLowStock(
      page: number,
      signal?: AbortSignal,
    ): Promise<PageResponse<LowStockItem>> {
      const response = await client.get<
        ApiResponse<PageResponse<LowStockItem>>
      >(`${BASE_PATH}/low-stock`, {
        params: { page, size: LOW_STOCK_PAGE_SIZE },
        signal,
      });
      return unwrap(response.data, msg('Could not load low stock'));
    },

    /**
     * Saves a variant's reorder level; the server records the change in the audit log.
     *
     * @param {string} variantId - Variant whose threshold changes.
     * @param {number} reorderLevel - New threshold, from 0 to 100000.
     * @returns {Promise<InventoryLevel>} Stock and threshold after saving.
     */
    async updateReorderLevel(
      variantId: string,
      reorderLevel: number,
    ): Promise<InventoryLevel> {
      const response = await client.patch<ApiResponse<InventoryLevel>>(
        `${BASE_PATH}/${encodeURIComponent(variantId)}/reorder-level`,
        { reorderLevel },
      );
      return unwrap(response.data, msg('Could not save threshold'));
    },
  };
}
