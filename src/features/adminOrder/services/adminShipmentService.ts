import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios.ts';
import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { ApiResponse } from '../../../shared/types/apiType.ts';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type {
  AddTrackingEventPayload,
  AdminShipment,
  AdminShipmentTimeline,
  AdminShipmentTrackingEvent,
  CreateShipmentPayload,
  ShippingCarrier,
} from '../types/adminShipmentType.ts';

function isShipmentNotFoundError(error: unknown): boolean {
  return (
    error instanceof ApiRequestError &&
    (error.status === 404 || error.code === 'SHIPMENT_NOT_FOUND')
  );
}

/**
 * Administrative Shipping & Manual Tracking API Service (US-36 / US-37).
 */
export const adminShipmentService = {
  async getCarriers(signal?: AbortSignal): Promise<ShippingCarrier[]> {
    const response = await staffAxios.get<ApiResponse<ShippingCarrier[]>>(
      '/v1/admin/shipping-carriers',
      { signal },
    );
    if (response.data?.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not load carriers.'),
    );
  },

  async getShipmentByOrderId(
    orderId: string,
    signal?: AbortSignal,
  ): Promise<AdminShipment | null> {
    try {
      const response = await staffAxios.get<ApiResponse<AdminShipment>>(
        `/v1/admin/orders/${encodeURIComponent(orderId)}/shipments`,
        { signal },
      );
      if (response.data?.success) {
        return response.data.data ?? null;
      }
      throw new Error(
        response.data?.error?.message || msg('Could not load shipment.'),
      );
    } catch (error) {
      if (isShipmentNotFoundError(error)) {
        return null;
      }
      throw error;
    }
  },

  async getTrackingTimeline(
    trackingCode: string,
    signal?: AbortSignal,
  ): Promise<AdminShipmentTimeline | null> {
    const trimmed = trackingCode.trim();
    if (!trimmed) {
      return null;
    }
    try {
      const response = await axiosInstance.get<
        ApiResponse<AdminShipmentTimeline>
      >(`/v1/shipments/track/${encodeURIComponent(trimmed)}`, { signal });
      if (response.data?.success) {
        return response.data.data ?? null;
      }
      throw new Error(
        response.data?.error?.message ||
          msg('Could not load tracking history.'),
      );
    } catch (error) {
      if (isShipmentNotFoundError(error)) {
        return null;
      }
      throw error;
    }
  },

  async createShipment(
    orderId: string,
    payload: CreateShipmentPayload,
  ): Promise<AdminShipment> {
    const response = await staffAxios.post<ApiResponse<AdminShipment>>(
      `/v1/admin/orders/${encodeURIComponent(orderId)}/shipments`,
      payload,
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not create shipment.'),
    );
  },

  async addTrackingEvent(
    shipmentId: string,
    payload: AddTrackingEventPayload,
  ): Promise<AdminShipmentTrackingEvent> {
    const response = await staffAxios.post<
      ApiResponse<AdminShipmentTrackingEvent>
    >(`/v1/admin/shipments/${encodeURIComponent(shipmentId)}/events`, payload);
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(
      response.data?.error?.message || msg('Could not update tracking.'),
    );
  },
};
