import { msg } from '../../../shared/i18n/language.ts';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { PlacedOrder } from '../types/orderType';
import type { SepayStatus } from '../utils/sepayStatus';

const path = '/v1/payments/sepay';
export function useSandboxEnabled() {
  return useSandboxConfig().data === true;
}
export function useSandboxConfig() {
  return useQuery({
    queryKey: ['sepay-enabled'],
    retry: false,
    queryFn: async () => {
      const res = await axiosInstance.get<ApiResponse<boolean>>(
        path + '/enabled',
      );
      if (!res.data.success || typeof res.data.data !== 'boolean')
        throw new Error(msg('Payment configuration unavailable'));
      return res.data.data;
    },
  });
}
function headers(placed: PlacedOrder) {
  return placed.guestPaymentProof
    ? { 'X-Guest-Payment-Proof': placed.guestPaymentProof }
    : undefined;
}
export async function prepare(placed: PlacedOrder) {
  const { data } = await axiosInstance.post<
    ApiResponse<{ fields: Record<string, string>; expiresAt: string }>
  >(path + '/' + placed.order.id + '/checkout', null, {
    headers: headers(placed),
  });
  if (!data.success || !data.data)
    throw new Error(msg('Could not create payment request.'));
  return data.data;
}
export async function getPayment(placed: PlacedOrder) {
  const { data } = await axiosInstance.get<ApiResponse<SepayStatus>>(
    path + '/' + placed.order.id + '/status',
    { headers: headers(placed) },
  );
  if (!data.success || !data.data)
    throw new Error(msg('Status not confirmed.'));
  return data.data;
}
