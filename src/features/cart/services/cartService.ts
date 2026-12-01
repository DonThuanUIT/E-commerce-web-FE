import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { Cart } from '../types/cartType';

function headers(guestToken?: string | null) {
  return guestToken ? { 'X-Guest-Cart-Token': guestToken } : undefined;
}

function getData(response: ApiResponse<Cart>) {
  if (!response.success) throw new Error(response.error.message);
  return response.data;
}

export const cartService = {
  async get(guestToken?: string | null, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<ApiResponse<Cart>>('/v1/cart', {
      headers: headers(guestToken),
      signal,
    });
    return getData(data);
  },
  async add(variantId: string, quantity: number, guestToken?: string | null) {
    const { data } = await axiosInstance.post<ApiResponse<Cart>>(
      '/v1/cart/items',
      { variantId, quantity },
      { headers: headers(guestToken) },
    );
    return getData(data);
  },
  async update(itemId: string, quantity: number, guestToken?: string | null) {
    const { data } = await axiosInstance.patch<ApiResponse<Cart>>(
      `/v1/cart/items/${itemId}`,
      { quantity },
      { headers: headers(guestToken) },
    );
    return getData(data);
  },
  async remove(itemId: string, guestToken?: string | null) {
    const { data } = await axiosInstance.delete<ApiResponse<Cart>>(
      `/v1/cart/items/${itemId}`,
      { headers: headers(guestToken) },
    );
    return getData(data);
  },
};
