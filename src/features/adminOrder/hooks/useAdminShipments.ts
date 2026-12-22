import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '../../../shared/api/apiRequestError';
import { adminShipmentService } from '../services/adminShipmentService';
import type {
  AddTrackingEventPayload,
  CreateShipmentPayload,
} from '../types/adminShipmentType';
import { adminOrderKeys } from './useAdminOrders';

export const adminShipmentKeys = {
  all: ['admin-shipments'] as const,
  carriers: () => [...adminShipmentKeys.all, 'carriers'] as const,
  byOrder: (orderId: string) =>
    [...adminShipmentKeys.all, 'order', orderId] as const,
  timeline: (trackingCode: string) =>
    [
      ...adminShipmentKeys.all,
      'timeline',
      trackingCode.trim().toUpperCase(),
    ] as const,
};

export function useShippingCarriers(enabled = true) {
  return useQuery({
    queryKey: adminShipmentKeys.carriers(),
    queryFn: ({ signal }) => adminShipmentService.getCarriers(signal),
    enabled,
    staleTime: 1000 * 60 * 5,
  });
}

export function useAdminOrderShipment(
  orderId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: adminShipmentKeys.byOrder(orderId || ''),
    queryFn: ({ signal }) =>
      adminShipmentService.getShipmentByOrderId(orderId!, signal),
    enabled: Boolean(orderId) && enabled,
    retry: false,
    staleTime: 1000 * 30,
  });
}

export function useAdminShipmentTimeline(
  trackingCode: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: adminShipmentKeys.timeline(trackingCode || ''),
    queryFn: ({ signal }) =>
      adminShipmentService.getTrackingTimeline(trackingCode!, signal),
    enabled: Boolean(trackingCode?.trim()) && enabled,
    retry: false,
    staleTime: 1000 * 15,
  });
}

export function useCreateAdminShipment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      payload,
    }: {
      orderId: string;
      payload: CreateShipmentPayload;
    }) => adminShipmentService.createShipment(orderId, payload),
    onSuccess: async (shipment, { orderId }) => {
      const normalizedCode = shipment.trackingCode.trim().toUpperCase();
      queryClient.setQueryData(adminShipmentKeys.byOrder(orderId), shipment);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminShipmentKeys.byOrder(orderId),
        }),
        queryClient.invalidateQueries({
          queryKey: adminShipmentKeys.timeline(shipment.trackingCode),
        }),
        queryClient.invalidateQueries({
          queryKey: ['shipment-tracking', normalizedCode],
        }),
        queryClient.invalidateQueries({
          queryKey: adminOrderKeys.detail(orderId),
        }),
        queryClient.invalidateQueries({
          queryKey: adminOrderKeys.lists(),
        }),
      ]);
    },
    onError: async (error, { orderId }) => {
      if (error instanceof ApiRequestError && error.status === 409) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: adminShipmentKeys.byOrder(orderId),
          }),
          queryClient.invalidateQueries({
            queryKey: adminOrderKeys.detail(orderId),
          }),
          queryClient.invalidateQueries({
            queryKey: adminOrderKeys.lists(),
          }),
        ]);
      }
    },
  });
}

export function useAddAdminTrackingEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      shipmentId,
      payload,
    }: {
      orderId: string;
      shipmentId: string;
      trackingCode: string;
      payload: AddTrackingEventPayload;
    }) => adminShipmentService.addTrackingEvent(shipmentId, payload),
    onSuccess: async (_event, { orderId, trackingCode }) => {
      const normalizedCode = trackingCode.trim().toUpperCase();
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminShipmentKeys.byOrder(orderId),
        }),
        queryClient.invalidateQueries({
          queryKey: adminShipmentKeys.timeline(trackingCode),
        }),
        queryClient.invalidateQueries({
          queryKey: ['shipment-tracking', normalizedCode],
        }),
        queryClient.invalidateQueries({
          queryKey: adminOrderKeys.detail(orderId),
        }),
        queryClient.invalidateQueries({
          queryKey: adminOrderKeys.lists(),
        }),
      ]);
    },
    onError: async (error, { orderId, trackingCode }) => {
      if (error instanceof ApiRequestError && error.status === 409) {
        const normalizedCode = trackingCode.trim().toUpperCase();
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: adminShipmentKeys.byOrder(orderId),
          }),
          queryClient.invalidateQueries({
            queryKey: adminShipmentKeys.timeline(trackingCode),
          }),
          queryClient.invalidateQueries({
            queryKey: ['shipment-tracking', normalizedCode],
          }),
          queryClient.invalidateQueries({
            queryKey: adminOrderKeys.detail(orderId),
          }),
          queryClient.invalidateQueries({
            queryKey: adminOrderKeys.lists(),
          }),
        ]);
      }
    },
  });
}
