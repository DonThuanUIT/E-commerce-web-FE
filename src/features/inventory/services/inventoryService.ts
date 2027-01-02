import { msg } from '../../../shared/i18n/language.ts';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import type { ApiResponse, PageResponse } from '../../../shared/types/apiType';

interface Stock {
  onHand: number;
  reserved: number;
  available: number;
}
export interface Variant extends Stock {
  variantId: string;
  sku: string;
  productName: string;
  options: string | null;
  /** Restock threshold set by staff (US-34). */
  reorderLevel: number;
  /** Whether on-hand stock is below the reorder level. */
  belowReorderLevel: boolean;
}
export interface Movement {
  direction: 'IN' | 'OUT';
  quantity: number;
  reason: string;
}
export interface MovementEntry {
  id: string;
  typeCode: string;
  typeName: string;
  delta: number;
  refType: string | null;
  refId: string | null;
  reason: string | null;
  staffId: string | null;
  staffName: string | null;
  createdAt: string | null;
}

const base = '/v1/admin/inventory';
function unwrap<T>(body: ApiResponse<T>) {
  if (!body.success || !body.data)
    throw new Error(msg('Invalid inventory response'));
  return body.data;
}
export async function listInventory(
  q: string,
  page: number,
  signal: AbortSignal,
) {
  const res = await staffAxios.get<ApiResponse<PageResponse<Variant>>>(
    base + '/variants',
    { params: { q, page, size: 10 }, signal },
  );
  return unwrap(res.data);
}
export async function listMovements(
  variantId: string,
  page: number,
  signal: AbortSignal,
) {
  const res = await staffAxios.get<ApiResponse<PageResponse<MovementEntry>>>(
    base + '/' + encodeURIComponent(variantId) + '/movements',
    { params: { page, size: 10 }, signal },
  );
  return unwrap(res.data);
}
export async function recordMovement(id: string, command: Movement) {
  const res = await staffAxios.post<ApiResponse<Stock>>(
    base + '/' + id + '/movements',
    command,
  );
  return unwrap(res.data);
}
