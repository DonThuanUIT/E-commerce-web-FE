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

export type AdminShipment = ShipmentInfo;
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
    label: 'Đã lấy hàng (PICKED_UP)',
    hint: 'Đơn vị vận chuyển đã nhận kiện hàng từ kho.',
  },
  {
    code: 'IN_TRANSIT',
    label: 'Đang trung chuyển (IN_TRANSIT)',
    hint: 'Kiện hàng đang luân chuyển giữa các kho phân loại.',
  },
  {
    code: 'DELIVERING',
    label: 'Đang giao hàng (DELIVERING)',
    hint: 'Shipper đang trên đường giao tới người nhận.',
  },
  {
    code: 'DELIVERY_FAILED',
    label: 'Giao hàng thất bại (DELIVERY_FAILED)',
    hint: 'Ghi nhận sự cố giao không thành công; có thể phát lại sau.',
  },
  {
    code: 'DELIVERED',
    label: 'Giao thành công (DELIVERED)',
    hint: 'Đồng bộ đơn hàng sang DELIVERED và khoá chuyển trạng thái vận đơn.',
  },
  {
    code: 'RETURNED',
    label: 'Chuyển hoàn (RETURNED)',
    hint: 'Trạng thái kết thúc — hoàn kiện hàng về kho.',
  },
  {
    code: 'CANCELLED',
    label: 'Hủy vận đơn (CANCELLED)',
    hint: 'Trạng thái kết thúc — vận đơn không còn hiệu lực giao.',
  },
  {
    code: 'READY',
    label: 'Sẵn sàng bàn giao (READY)',
    hint: 'Dùng khi bổ sung mốc đóng gói / chờ lấy hàng.',
  },
];
