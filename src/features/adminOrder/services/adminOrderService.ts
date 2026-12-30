import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type {
  AdminOrderDetail,
  AdminOrderPageResponse,
  AdminOrderQueryParams,
} from '../types/adminOrderType';
import { buildAdminOrderQueryParams } from '../utils/adminOrderQuery.ts';

export type AdminOrderAction =
  'confirm' | 'start-packing' | 'cancel' | 'complete-refund';

/**
 * Administrative Order Query API Service (`/api/v1/admin/orders`, US-47).
 */
export const adminOrderService = {
  async transitionOrder({
    orderId,
    action,
    reason,
    transactionRef,
  }: {
    orderId: string;
    action: AdminOrderAction;
    /** Required by the server when action is 'cancel'. */
    reason?: string;
    /** Required by the server when action is 'complete-refund'. */
    transactionRef?: string;
  }): Promise<AdminOrderDetail> {
    const body =
      reason !== undefined
        ? { reason }
        : transactionRef !== undefined
          ? { transactionRef }
          : undefined;
    const response = await staffAxios.post<ApiResponse<AdminOrderDetail>>(
      `/v1/admin/orders/${encodeURIComponent(orderId)}/${action}`,
      body,
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Could not update order status.'),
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
      response.data?.error?.message || msg('Could not load orders'),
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
      response.data?.error?.message || msg('Could not load order details'),
    );
  },
};
