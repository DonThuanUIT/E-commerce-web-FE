import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type {
  AdminOrderDetail,
  AdminOrderPageResponse,
  AdminOrderQueryParams,
} from '../types/adminOrderType';
import { buildAdminOrderQueryParams } from '../utils/adminOrderQuery.ts';

export type AdminOrderAction = 'confirm' | 'start-packing' | 'cancel';

/**
 * Administrative Order Query API Service (`/api/v1/admin/orders`, US-47).
 */
export const adminOrderService = {
  async transitionOrder({
    orderId,
    action,
    reason,
  }: {
    orderId: string;
    action: AdminOrderAction;
    /** Required by the server when action is 'cancel'. */
    reason?: string;
  }): Promise<AdminOrderDetail> {
    const response = await staffAxios.post<ApiResponse<AdminOrderDetail>>(
      `/v1/admin/orders/${encodeURIComponent(orderId)}/${action}`,
      reason === undefined ? undefined : { reason },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message ||
        'Không thể cập nhật trạng thái đơn hàng.',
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
