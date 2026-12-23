import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import type {
  AddCartItemPayload,
  Cart,
  UpdateCartItemPayload,
} from '../types/cartType';
import { guestCartTokenStorage } from '../utils/guestCartTokenStorage';

function buildGuestCartHeaders(): Record<string, string> | undefined {
  // Only attach guest token when visitor is not authenticated as a signed-in customer
  if (customerTokenStorage.getAccessToken()) {
    return undefined;
  }
  const guestToken = guestCartTokenStorage.getToken();
  return guestToken ? { 'X-Guest-Cart-Token': guestToken } : undefined;
}

function persistGuestTokenIfReturned(cart: Cart): Cart {
  if (!customerTokenStorage.getAccessToken() && cart.guestToken) {
    guestCartTokenStorage.setToken(cart.guestToken);
  }
  return cart;
}

/**
 * Service handling guest and authenticated customer shopping cart endpoints (`/api/v1/cart`).
 */
export const cartService = {
  async getCart(signal?: AbortSignal): Promise<Cart> {
    const response = await axiosInstance.get<ApiResponse<Cart>>('/v1/cart', {
      signal,
      headers: buildGuestCartHeaders(),
    });

    if (response.data?.success && response.data.data) {
      return persistGuestTokenIfReturned(response.data.data);
    }

    throw new Error(
      response.data?.error?.message || msg('Could not load cart'),
    );
  },

  async addItem(payload: AddCartItemPayload): Promise<Cart> {
    const response = await axiosInstance.post<ApiResponse<Cart>>(
      '/v1/cart/items',
      payload,
      {
        headers: buildGuestCartHeaders(),
      },
    );

    if (response.data?.success && response.data.data) {
      return persistGuestTokenIfReturned(response.data.data);
    }

    throw new Error(response.data?.error?.message || msg('Could not add item'));
  },

  async updateItemQuantity(
    itemId: string,
    payload: UpdateCartItemPayload,
  ): Promise<Cart> {
    const response = await axiosInstance.patch<ApiResponse<Cart>>(
      `/v1/cart/items/${encodeURIComponent(itemId)}`,
      payload,
      {
        headers: buildGuestCartHeaders(),
      },
    );

    if (response.data?.success && response.data.data) {
      return persistGuestTokenIfReturned(response.data.data);
    }

    throw new Error(
      response.data?.error?.message || msg('Could not update quantity'),
    );
  },

  async removeItem(itemId: string): Promise<Cart> {
    const response = await axiosInstance.delete<ApiResponse<Cart>>(
      `/v1/cart/items/${encodeURIComponent(itemId)}`,
      {
        headers: buildGuestCartHeaders(),
      },
    );

    if (response.data?.success && response.data.data) {
      return persistGuestTokenIfReturned(response.data.data);
    }

    throw new Error(
      response.data?.error?.message || msg('Could not remove item'),
    );
  },
};
