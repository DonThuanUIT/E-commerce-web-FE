import { msg } from '../../../shared/i18n/language.ts';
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
    { code: 'READY', label: msg('Parcel packed') },
    { code: 'PICKED_UP', label: msg('Picked up') },
    { code: 'IN_TRANSIT', label: msg('In transit') },
    { code: 'DELIVERING', label: msg('Out for delivery') },
    { code: 'DELIVERED', label: msg('Delivered') },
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
  READY: msg('Ready for pickup'),
  PICKED_UP: msg('Picked up by carrier'),
  IN_TRANSIT: msg('In transit'),
  DELIVERING: msg('Out for delivery'),
  DELIVERY_FAILED: msg('Delivery failed'),
  DELIVERED: msg('Delivery successful'),
  CANCELLED: msg('Shipment cancelled'),
  RETURNED: msg('Returning'),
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
  return statusName?.trim() || msg('Updating');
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
