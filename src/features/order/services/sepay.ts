import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { PlacedOrder } from '../types/orderType';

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
        throw new Error('Không xác định được cấu hình thanh toán.');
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
    throw new Error('Không tạo được yêu cầu thanh toán.');
  return data.data;
}
interface Status {
  orderCode: string;
  amount: number;
  orderStatus: string;
  paymentStatus: string;
}
export async function getPayment(placed: PlacedOrder) {
  const { data } = await axiosInstance.get<ApiResponse<Status>>(
    path + '/' + placed.order.id + '/status',
    { headers: headers(placed) },
  );
  if (!data.success || !data.data)
    throw new Error('Chưa xác nhận được trạng thái.');
  return data.data;
}
