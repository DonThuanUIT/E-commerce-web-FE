import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { ShipmentEventStatusCode } from '../types/adminShipmentType.ts';

const PRE_SHIPMENT_ORDER_STATUSES = new Set([
  'PENDING',
  'CONFIRMED',
  'PACKING',
]);

export function canOrderHaveShipment(orderStatusCode?: string | null): boolean {
  const normalized = orderStatusCode?.trim().toUpperCase();
  if (!normalized) {
    return false;
  }
  return !PRE_SHIPMENT_ORDER_STATUSES.has(normalized);
}

export function getSuggestedNextTrackingStatus(
  currentStatusCode?: string | null,
): ShipmentEventStatusCode {
  switch (currentStatusCode?.trim().toUpperCase()) {
    case 'READY':
      return 'PICKED_UP';
    case 'PICKED_UP':
      return 'IN_TRANSIT';
    case 'IN_TRANSIT':
      return 'DELIVERING';
    case 'DELIVERING':
      return 'DELIVERED';
    case 'DELIVERY_FAILED':
      return 'DELIVERING';
    default:
      return 'IN_TRANSIT';
  }
}

export function getAdminShipmentBadgeClass(statusCode?: string | null): string {
  switch (statusCode?.trim().toUpperCase()) {
    case 'DELIVERED':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'DELIVERY_FAILED':
      return 'border-orange-200 bg-orange-50 text-orange-800';
    case 'PICKED_UP':
    case 'IN_TRANSIT':
    case 'DELIVERING':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'CANCELLED':
      return 'border-rose-200 bg-rose-50 text-rose-800';
    case 'RETURNED':
      return 'border-purple-200 bg-purple-50 text-purple-800';
    default:
      return 'border-blue-200 bg-blue-50 text-blue-800';
  }
}

export interface CreateShipmentFormValues {
  carrierId: string;
  trackingCode: string;
  shippingFeeActual: string;
}

export type CreateShipmentFormErrors = Partial<
  Record<'carrierId' | 'trackingCode' | 'shippingFeeActual', string>
>;

export function validateCreateShipmentForm(
  values: CreateShipmentFormValues,
): CreateShipmentFormErrors {
  const errors: CreateShipmentFormErrors = {};

  if (!values.carrierId.trim()) {
    errors.carrierId = 'Vui lòng chọn đơn vị vận chuyển.';
  }

  const trimmedCode = values.trackingCode.trim();
  if (!trimmedCode) {
    errors.trackingCode = 'Vui lòng nhập mã vận đơn.';
  } else if (trimmedCode.length > 100) {
    errors.trackingCode = 'Mã vận đơn tối đa 100 ký tự.';
  }

  const trimmedFee = values.shippingFeeActual.trim();
  if (trimmedFee !== '') {
    const parsed = Number(trimmedFee);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
      errors.shippingFeeActual =
        'Phí vận chuyển thực tế phải là số nguyên không âm.';
    }
  }

  return errors;
}

export interface TrackingEventFormValues {
  status: string;
  location: string;
  description: string;
  occurredAtLocal: string;
}

export type TrackingEventFormErrors = Partial<
  Record<'status' | 'location' | 'description' | 'occurredAtLocal', string>
>;

export function validateTrackingEventForm(
  values: TrackingEventFormValues,
): TrackingEventFormErrors {
  const errors: TrackingEventFormErrors = {};

  if (!values.status.trim()) {
    errors.status = 'Vui lòng chọn trạng thái cập nhật.';
  } else if (values.status.trim().length > 50) {
    errors.status = 'Mã trạng thái tối đa 50 ký tự.';
  }

  const trimmedLocation = values.location.trim();
  if (!trimmedLocation) {
    errors.location = 'Vui lòng nhập vị trí / bưu cục cập nhật.';
  } else if (trimmedLocation.length > 255) {
    errors.location = 'Vị trí tối đa 255 ký tự.';
  }

  if (values.description.trim().length > 1000) {
    errors.description = 'Mô tả chi tiết tối đa 1000 ký tự.';
  }

  const trimmedOccurredAt = values.occurredAtLocal.trim();
  if (trimmedOccurredAt !== '' && !toIsoFromDateTimeLocal(trimmedOccurredAt)) {
    errors.occurredAtLocal = 'Thời điểm xảy ra không hợp lệ.';
  }

  return errors;
}

export function toIsoFromDateTimeLocal(
  localValue?: string | null,
): string | undefined {
  const trimmed = localValue?.trim();
  if (!trimmed) {
    return undefined;
  }
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) {
    return undefined;
  }
  return dt.toISOString();
}

export function generateTrackingCode(carrierCode?: string | null): string {
  const prefix = (carrierCode?.trim().toUpperCase() || 'SHIP').replace(
    /[^A-Z0-9]/g,
    '',
  );
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${y}${m}${d}-${suffix}`;
}

export function getShipmentErrorMessage(
  error: unknown,
  fallback = 'Không thể thực hiện thao tác vận đơn.',
): string {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case 'CARRIER_NOT_FOUND':
        return 'Đơn vị vận chuyển không tồn tại hoặc đã ngừng hoạt động.';
      case 'SHIPMENT_NOT_FOUND':
        return 'Không tìm thấy vận đơn tương ứng.';
      case 'DUPLICATE_TRACKING_CODE':
        return 'Mã vận đơn này đã tồn tại cho đơn vị vận chuyển đã chọn.';
      case 'INVALID_ORDER_STATUS_FOR_SHIPMENT':
        return 'Đơn hàng phải ở trạng thái PACKING (Đang đóng gói) mới có thể tạo vận đơn.';
      case 'SHIPMENT_ALREADY_EXISTS_FOR_ORDER':
        return 'Đơn hàng này đã có vận đơn. Vui lòng làm mới trang để xem chi tiết.';
      case 'INVALID_SHIPMENT_STATUS':
        return 'Trạng thái hành trình vận đơn không hợp lệ.';
      case 'SHIPMENT_ALREADY_TERMINAL':
        return 'Vận đơn đã ở trạng thái kết thúc (DELIVERED/RETURNED/CANCELLED), không thể chuyển tiếp.';
      case 'FORBIDDEN':
      case 'ACCESS_DENIED':
        return 'Bạn không có quyền shipment:write để thực hiện thao tác này.';
      default:
        return error.message || fallback;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
