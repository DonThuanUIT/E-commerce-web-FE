import { msg } from '../../../shared/i18n/language.ts';
import type {
  ShipmentInfo,
  ShipmentTrackingEvent,
  ShipmentTrackingTimeline,
} from '../../order/types/orderType.ts';

export interface ShippingCarrier {
  id: string;
  code: string;
  name: string;
  trackingUrlTemplate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminShipment extends ShipmentInfo {
  orderId: string;
  shippingFeeActual: number | null;
  packedBy: string | null;
}
export type AdminShipmentTrackingEvent = ShipmentTrackingEvent;
export type AdminShipmentTimeline = ShipmentTrackingTimeline;

export interface CreateShipmentPayload {
  carrierId: string;
  trackingCode: string;
  shippingFeeActual: number | null;
}

export type ShipmentEventStatusCode =
  | 'READY'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERING'
  | 'DELIVERY_FAILED'
  | 'DELIVERED'
  | 'RETURNED'
  | 'CANCELLED';

export interface AddTrackingEventPayload {
  status: ShipmentEventStatusCode;
  location: string;
  description?: string | null;
  occurredAt?: string | null;
}

export const MANUAL_TRACKING_STATUS_OPTIONS: ReadonlyArray<{
  code: ShipmentEventStatusCode;
  label: string;
  hint: string;
}> = [
  {
    code: 'PICKED_UP',
    label: msg('Picked up'),
    hint: msg('Carrier collected the parcel.'),
  },
  {
    code: 'IN_TRANSIT',
    label: msg('In transit'),
    hint: msg('Moving between distribution centers.'),
  },
  {
    code: 'DELIVERING',
    label: msg('Out for delivery'),
    hint: msg('On the way to the recipient.'),
  },
  {
    code: 'DELIVERY_FAILED',
    label: msg('Delivery failed'),
    hint: msg('Record a failed delivery. Retry or return the parcel.'),
  },
  {
    code: 'DELIVERED',
    label: msg('Delivered'),
    hint: msg('Mark the order delivered and close tracking.'),
  },
  {
    code: 'RETURNED',
    label: msg('Returned'),
    hint: msg('Final status — returned to sender.'),
  },
  {
    code: 'CANCELLED',
    label: msg('Cancelled'),
    hint: msg('Final status — shipment cancelled.'),
  },
  {
    code: 'READY',
    label: msg('Ready for handover'),
    hint: msg('Packing complete or awaiting pickup.'),
  },
];
