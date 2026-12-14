import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import type {
  AdminOrderDetail,
  AdminOrderPageResponse,
  AdminOrderQueryParams,
} from '../types/adminOrderType';
import { buildAdminOrderQueryParams } from '../utils/adminOrderQuery';

/**
 * Administrative Order Query API Service (`/api/v1/admin/orders`, US-47).
 */
export const adminOrderService = {
  async startPacking(orderId: string): Promise<AdminOrderDetail> {
    const response = await staffAxios.post<ApiResponse<AdminOrderDetail>>(
      `/v1/admin/orders/${encodeURIComponent(orderId)}/start-packing`,
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể bắt đầu đóng gói đơn hàng.',
    );
  },

  async getOrders(
    params: AdminOrderQueryParams = {},
    signal?: AbortSignal,
  ): Promise<AdminOrderPageResponse> {
    const response = await staffAxios.get<ApiResponse<AdminOrderPageResponse>>(
      '/v1/admin/orders',
      {
        params: buildAdminOrderQueryParams(params),
        signal,
      },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải danh sách đơn hàng',
    );
  },

  async getOrderDetail(
    orderId: string,
    signal?: AbortSignal,
  ): Promise<AdminOrderDetail> {
    const response = await staffAxios.get<ApiResponse<AdminOrderDetail>>(
      `/v1/admin/orders/${encodeURIComponent(orderId)}`,
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải chi tiết đơn hàng',
    );
  },
};
