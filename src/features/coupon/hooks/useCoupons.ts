import { useState } from 'react';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { couponService } from '../services/couponService';
import type { Coupon, CouponCommand } from '../types/couponType';

const detailKey = (staffId: string, id: string) =>
  ['coupons', staffId, id] as const;

export function useCoupons(staffId: string) {
  const storageKey = `atelier_coupon_ids:${staffId}`;
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(
        localStorage.getItem(storageKey) ?? '[]',
      );
      return Array.isArray(saved)
        ? saved.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  });
  const client = useQueryClient();
  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: detailKey(staffId, id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        couponService.get(id, signal),
    })),
  });

  function remember(coupon: Coupon) {
    client.setQueryData(detailKey(staffId, coupon.id), coupon);
    if (ids.includes(coupon.id)) return;
    const nextIds = [coupon.id, ...ids];
    setIds(nextIds);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextIds));
    } catch {
      // The loaded coupon remains available in this session.
    }
  }

  const lookup = useMutation({
    mutationFn: (id: string) => couponService.get(id),
    onSuccess: remember,
  });
  const save = useMutation({
    mutationFn: ({ command, id }: { command: CouponCommand; id?: string }) =>
      couponService.save(command, id),
    onSuccess: remember,
  });
  const disable = useMutation({
    mutationFn: couponService.disable,
    onSuccess: remember,
  });
  return {
    rows: queries.flatMap((query) => (query.data ? [query.data] : [])),
    queries,
    lookup,
    save,
    disable,
  };
}
