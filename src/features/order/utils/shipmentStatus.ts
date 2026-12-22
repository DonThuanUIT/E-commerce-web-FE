import type { ShipmentTrackingEvent } from '../types/orderType.ts';

export type CanonicalShipmentStatus =
  | 'READY'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERING'
  | 'DELIVERY_FAILED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED';

export interface ShipmentTimelineMilestone {
  code: CanonicalShipmentStatus;
  label: string;
}

export const SHIPMENT_TIMELINE_MILESTONES: readonly ShipmentTimelineMilestone[] =
  [
    { code: 'READY', label: 'Đã đóng gói' },
    { code: 'PICKED_UP', label: 'Đã lấy hàng' },
    { code: 'IN_TRANSIT', label: 'Đang trung chuyển' },
    { code: 'DELIVERING', label: 'Đang giao hàng' },
    { code: 'DELIVERED', label: 'Đã giao hàng' },
  ];

const NUMERIC_TO_CODE: Record<number, CanonicalShipmentStatus> = {
  1: 'READY',
  2: 'PICKED_UP',
  3: 'DELIVERING',
  4: 'DELIVERED',
  5: 'CANCELLED',
  6: 'RETURNED',
  7: 'IN_TRANSIT',
  8: 'DELIVERY_FAILED',
};

const KNOWN_CODES = new Set<string>([
  'READY',
  'PICKED_UP',
  'IN_TRANSIT',
  'DELIVERING',
  'DELIVERY_FAILED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
]);

const CODE_TO_LABEL: Record<string, string> = {
  READY: 'Sẵn sàng bàn giao ĐVVC',
  PICKED_UP: 'Đơn vị vận chuyển đã lấy hàng',
  IN_TRANSIT: 'Đang trung chuyển',
  DELIVERING: 'Đang giao hàng',
  DELIVERY_FAILED: 'Giao hàng thất bại',
  DELIVERED: 'Giao hàng thành công',
  CANCELLED: 'Vận đơn đã hủy',
  RETURNED: 'Đang hoàn hàng',
};

const CODE_TO_STEP_INDEX: Record<string, number> = {
  READY: 0,
  PICKED_UP: 1,
  IN_TRANSIT: 2,
  DELIVERING: 3,
  DELIVERY_FAILED: 3,
  DELIVERED: 4,
};

export function normalizeShipmentStatusCode(
  status?: number | null,
  statusName?: string | null,
): string {
  const normalizedName = statusName?.trim().toUpperCase() ?? '';
  if (KNOWN_CODES.has(normalizedName)) {
    return normalizedName;
  }
  if (typeof status === 'number' && NUMERIC_TO_CODE[status]) {
    return NUMERIC_TO_CODE[status];
  }
  return normalizedName || 'UNKNOWN';
}

export function getShipmentStatusLabel(
  status?: number | null,
  statusName?: string | null,
): string {
  const code = normalizeShipmentStatusCode(status, statusName);
  if (CODE_TO_LABEL[code]) {
    return CODE_TO_LABEL[code];
  }
  return statusName?.trim() || 'Đang cập nhật';
}

export function getShipmentStepIndex(
  status?: number | null,
  statusName?: string | null,
): number {
  const code = normalizeShipmentStatusCode(status, statusName);
  return CODE_TO_STEP_INDEX[code] ?? -1;
}

export function isTerminalShipmentStatus(
  status?: number | null,
  statusName?: string | null,
): boolean {
  const code = normalizeShipmentStatusCode(status, statusName);
  return code === 'DELIVERED' || code === 'CANCELLED' || code === 'RETURNED';
}

export function isTerminalNegativeShipmentStatus(
  status?: number | null,
  statusName?: string | null,
): boolean {
  const code = normalizeShipmentStatusCode(status, statusName);
  return code === 'CANCELLED' || code === 'RETURNED';
}

export function sortTrackingEventsDesc(
  events: readonly ShipmentTrackingEvent[],
): ShipmentTrackingEvent[] {
  return [...events].sort((a, b) => {
    const aOccurred = Date.parse(a.occurredAt ?? '');
    const bOccurred = Date.parse(b.occurredAt ?? '');
    const safeAOccurred = Number.isFinite(aOccurred) ? aOccurred : 0;
    const safeBOccurred = Number.isFinite(bOccurred) ? bOccurred : 0;
    if (safeBOccurred !== safeAOccurred) {
      return safeBOccurred - safeAOccurred;
    }
    const aCreated = Date.parse(a.createdAt ?? '');
    const bCreated = Date.parse(b.createdAt ?? '');
    const safeACreated = Number.isFinite(aCreated) ? aCreated : 0;
    const safeBCreated = Number.isFinite(bCreated) ? bCreated : 0;
    return safeBCreated - safeACreated;
  });
}

export function isSafeExternalUrl(url?: string | null): boolean {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}
