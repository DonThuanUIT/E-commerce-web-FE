import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage';
import type {
  CancelOrderPayload,
  CouponPricing,
  OrderDetail,
  OrderSummary,
  PlaceOrderPayload,
  PlacedOrder,
  ShipmentTrackingTimeline,
} from '../types/orderType';

function buildCheckoutHeaders(): Record<string, string> | undefined {
  if (customerTokenStorage.getAccessToken()) {
    return undefined;
  }
  const guestToken = guestCartTokenStorage.getToken();
  return guestToken ? { 'X-Guest-Cart-Token': guestToken } : undefined;
}

/**
 * Service handling customer orders, order placement, cancellation, and shipment tracking.
 */
export const orderService = {
  async previewCoupon(couponCode: string): Promise<CouponPricing> {
    const response = await axiosInstance.post<ApiResponse<CouponPricing>>(
      '/v1/orders/coupon-preview',
      { couponCode: couponCode.trim() },
      { headers: buildCheckoutHeaders() },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể kiểm tra mã giảm giá.',
    );
  },

  async placeOrder(payload: PlaceOrderPayload): Promise<PlacedOrder> {
    const response = await axiosInstance.post<ApiResponse<PlacedOrder>>(
      '/v1/orders',
      payload,
      {
        headers: buildCheckoutHeaders(),
      },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể đặt hàng. Vui lòng thử lại.',
    );
  },

  async getMyOrders(signal?: AbortSignal): Promise<OrderSummary[]> {
    const response = await axiosInstance.get<ApiResponse<OrderSummary[]>>(
      '/v1/orders',
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải danh sách đơn hàng',
    );
  },

  async getMyOrderDetail(
    orderId: string,
    signal?: AbortSignal,
  ): Promise<OrderDetail> {
    const response = await axiosInstance.get<ApiResponse<OrderDetail>>(
      `/v1/orders/${encodeURIComponent(orderId)}`,
      { signal },
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể tải chi tiết đơn hàng',
    );
  },

  async cancelMyOrder(
    orderId: string,
    payload: CancelOrderPayload,
  ): Promise<OrderDetail> {
    const response = await axiosInstance.post<ApiResponse<OrderDetail>>(
      `/v1/orders/${encodeURIComponent(orderId)}/cancel`,
      payload,
    );

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không thể huỷ đơn hàng này',
    );
  },

  async trackShipment(
    trackingCode: string,
    signal?: AbortSignal,
  ): Promise<ShipmentTrackingTimeline> {
    const response = await axiosInstance.get<
      ApiResponse<ShipmentTrackingTimeline>
    >(`/v1/shipments/track/${encodeURIComponent(trackingCode.trim())}`, {
      signal,
    });

    if (response.data?.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || 'Không tìm thấy thông tin vận đơn',
    );
  },

  async getMyOrderTracking(
    orderId: string,
    signal?: AbortSignal,
  ): Promise<ShipmentTrackingTimeline | null> {
    const response = await axiosInstance.get<
      ApiResponse<ShipmentTrackingTimeline | null>
    >(`/v1/orders/${encodeURIComponent(orderId)}/tracking`, {
      signal,
    });

    if (response.data?.success) {
      return response.data.data ?? null;
    }

    throw new Error(
      response.data?.error?.message ||
        'Không thể tải thông tin hành trình vận đơn',
    );
  },
};
