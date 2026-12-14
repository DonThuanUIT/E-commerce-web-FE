import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EMPTY_CART } from '../../cart/types/cartType';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage';
import { orderService } from '../services/orderService';
import type { CancelOrderPayload, PlaceOrderPayload } from '../types/orderType';
import { placedOrderStorage } from '../utils/placedOrderStorage';

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (orderId: string) => [...orderKeys.all, 'detail', orderId] as const,
  orderTracking: (orderId: string) =>
    [...orderKeys.all, 'tracking', orderId] as const,
  tracking: (trackingCode: string) =>
    ['shipment-tracking', trackingCode.trim().toUpperCase()] as const,
};

export function usePlaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PlaceOrderPayload) =>
      orderService.placeOrder(payload),
    onSuccess: (placedOrder) => {
      placedOrderStorage.save(placedOrder);
      guestCartTokenStorage.clear();
      queryClient.setQueryData(['cart', 'customer'], EMPTY_CART);
      queryClient.setQueryData(['cart', 'guest'], EMPTY_CART);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

export function useCouponPreview() {
  return useMutation({ mutationFn: orderService.previewCoupon });
}

export function useMyOrders() {
  return useQuery({
    queryKey: orderKeys.list(),
    queryFn: ({ signal }) => orderService.getMyOrders(signal),
    staleTime: 1000 * 30,
    retry: 1,
  });
}

export function useOrderDetail(orderId: string | undefined) {
  return useQuery({
    queryKey: orderKeys.detail(orderId || ''),
    queryFn: ({ signal }) => orderService.getMyOrderDetail(orderId!, signal),
    enabled: Boolean(orderId),
    staleTime: 1000 * 30,
    retry: 1,
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      payload,
    }: {
      orderId: string;
      payload: CancelOrderPayload;
    }) => orderService.cancelMyOrder(orderId, payload),
    onSuccess: (updatedOrder) => {
      queryClient.setQueryData(orderKeys.detail(updatedOrder.id), updatedOrder);
      queryClient.invalidateQueries({
        queryKey: orderKeys.orderTracking(updatedOrder.id),
      });
      queryClient.invalidateQueries({ queryKey: orderKeys.list() });
    },
  });
}

export function useShipmentTracking(trackingCode: string) {
  const normalized = trackingCode.trim();
  return useQuery({
    queryKey: orderKeys.tracking(normalized),
    queryFn: ({ signal }) => orderService.trackShipment(normalized, signal),
    enabled: Boolean(normalized),
    retry: false,
  });
}

export function useOrderTracking(orderId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: orderKeys.orderTracking(orderId || ''),
    queryFn: ({ signal }) => orderService.getMyOrderTracking(orderId!, signal),
    enabled: Boolean(orderId) && enabled,
    staleTime: 1000 * 30,
    retry: 1,
  });
}
