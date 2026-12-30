import { staffAxios } from '../../staffAuth/services/staffAxios';
import type { ApiResponse, PageResponse } from '../../../shared/types/apiType';
import type { Coupon, CouponCommand } from '../types/couponType';

function unwrap<T>(data: ApiResponse<T>) {
  if (!data.success) throw new Error(data.error.message);
  return data.data;
}

const base = '/v1/admin/coupons';

export const couponService = {
  async list(page: number, signal?: AbortSignal) {
    const { data } = await staffAxios.get<ApiResponse<PageResponse<Coupon>>>(
      base,
      { params: { page, size: 20 }, signal },
    );
    return unwrap(data);
  },
  async get(id: string, signal?: AbortSignal) {
    const { data } = await staffAxios.get<ApiResponse<Coupon>>(
      `${base}/${id}`,
      { signal },
    );
    return unwrap(data);
  },
  async save(command: CouponCommand, id?: string) {
    const { data } = id
      ? await staffAxios.put<ApiResponse<Coupon>>(`${base}/${id}`, command)
      : await staffAxios.post<ApiResponse<Coupon>>(base, command);
    return unwrap(data);
  },
  async disable(id: string) {
    const { data } = await staffAxios.patch<ApiResponse<Coupon>>(
      `${base}/${id}/disable`,
    );
    return unwrap(data);
  },
  async enable(id: string) {
    const { data } = await staffAxios.patch<ApiResponse<Coupon>>(
      `${base}/${id}/enable`,
    );
    return unwrap(data);
  },
};
