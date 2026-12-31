import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { couponService } from '../services/couponService';
import type { Coupon, CouponCommand } from '../types/couponType';

const detailKey = (staffId: string, id: string) =>
  ['coupons', staffId, 'details', id] as const;

export function useCoupons(staffId: string, linkedIds: string[], page: number) {
  const client = useQueryClient();
  const listKey = ['coupons', staffId, 'list'] as const;
  const list = useQuery({
    queryKey: [...listKey, page],
    queryFn: ({ signal }) => couponService.list(page, signal),
    enabled: linkedIds.length === 0,
  });
  const details = useQueries({
    queries: linkedIds.map((id) => ({
      queryKey: detailKey(staffId, id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        couponService.get(id, signal),
    })),
  });

  function updateCache(coupon: Coupon) {
    client.setQueryData(detailKey(staffId, coupon.id), coupon);
    void client.invalidateQueries({ queryKey: listKey });
  }

  const lookup = useMutation({
    mutationFn: (id: string) => couponService.get(id),
    onSuccess: (coupon) =>
      client.setQueryData(detailKey(staffId, coupon.id), coupon),
  });
  const save = useMutation({
    mutationFn: ({ command, id }: { command: CouponCommand; id?: string }) =>
      couponService.save(command, id),
    onSuccess: updateCache,
  });
  const disable = useMutation({
    mutationFn: couponService.disable,
    onSuccess: updateCache,
  });
  const enable = useMutation({
    mutationFn: couponService.enable,
    onSuccess: updateCache,
  });
  return {
    rows: linkedIds.length
      ? details.flatMap((query) => (query.data ? [query.data] : []))
      : (list.data?.items ?? []),
    queries: linkedIds.length ? details : [list],
    pagination: linkedIds.length ? undefined : list.data,
    lookup,
    save,
    disable,
    enable,
  };
}
