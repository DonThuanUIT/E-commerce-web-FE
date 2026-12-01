import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { OrderDetail, OrderSummary } from '../types/orderType';

function unwrap<T>(data: ApiResponse<T>) {
  if (!data.success) throw new Error(data.error.message);
  return data.data;
}

const base = '/v1/orders';

export const orderService = {
  async list(signal?: AbortSignal) {
    const { data } = await axiosInstance.get<ApiResponse<OrderSummary[]>>(
      base,
      { signal },
    );
    return unwrap(data);
  },
  async detail(id: string, signal?: AbortSignal) {
    const { data } = await axiosInstance.get<ApiResponse<OrderDetail>>(
      `${base}/${encodeURIComponent(id)}`,
      { signal },
    );
    return unwrap(data);
  },
  async cancel(id: string, reason: string) {
    const { data } = await axiosInstance.post<ApiResponse<OrderDetail>>(
      `${base}/${encodeURIComponent(id)}/cancel`,
      { reason },
    );
    return unwrap(data);
  },
};
