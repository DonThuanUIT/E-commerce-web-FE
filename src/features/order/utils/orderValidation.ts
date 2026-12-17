import type { PlaceOrderPayload } from '../types/orderType';

export type CheckoutFieldErrors = Partial<
  Record<'recipientName' | 'phone' | 'address' | 'guestEmail' | 'note', string>
>;

const PHONE_PATTERN = /^\+?[0-9 .-]{8,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates checkout input matching Backend `PlaceOrderCommand` constraints.
 */
export function validatePlaceOrderPayload(
  payload: PlaceOrderPayload,
  isAuthenticated: boolean,
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};

  const recipientName = payload.recipientName.trim();
  if (!recipientName) {
    errors.recipientName = 'Vui lòng nhập họ tên người nhận';
  } else if (recipientName.length > 255) {
    errors.recipientName = 'Họ tên người nhận không được vượt quá 255 ký tự';
  }

  const phone = payload.phone.trim();
  if (!phone) {
    errors.phone = 'Vui lòng nhập số điện thoại nhận hàng';
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone =
      'Số điện thoại không hợp lệ (8-20 chữ số, có thể bắt đầu bằng +)';
  }

  const address = payload.address.trim();
  if (!address) {
    errors.address = 'Vui lòng nhập địa chỉ giao hàng đầy đủ';
  } else if (address.length > 500) {
    errors.address = 'Địa chỉ giao hàng không được vượt quá 500 ký tự';
  }

  const guestEmail = payload.guestEmail?.trim() || '';
  if (!isAuthenticated) {
    if (!guestEmail) {
      errors.guestEmail =
        'Vui lòng nhập email liên hệ để nhận thông tin đơn hàng';
    } else if (!EMAIL_PATTERN.test(guestEmail)) {
      errors.guestEmail = 'Địa chỉ email không đúng định dạng';
    } else if (guestEmail.length > 255) {
      errors.guestEmail = 'Email không được vượt quá 255 ký tự';
    }
  } else if (guestEmail && !EMAIL_PATTERN.test(guestEmail)) {
    errors.guestEmail = 'Địa chỉ email không đúng định dạng';
  }

  if (payload.note && payload.note.trim().length > 1000) {
    errors.note = 'Ghi chú không được vượt quá 1000 ký tự';
  }

  return errors;
}

export function validateCancelReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (!trimmed) {
    return 'Vui lòng nhập lý do huỷ đơn hàng';
  }
  if (trimmed.length > 500) {
    return 'Lý do huỷ đơn không được vượt quá 500 ký tự';
  }
  return null;
}

export function canRequestOrderReturn(statusCode?: string | null): boolean {
  return (statusCode || '').trim().toUpperCase() === 'DELIVERED';
}
