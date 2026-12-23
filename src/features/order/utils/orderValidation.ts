import { msg } from '../../../shared/i18n/language.ts';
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
    errors.recipientName = msg('Enter recipient name');
  } else if (recipientName.length > 255) {
    errors.recipientName = msg('Use up to 255 characters for recipient name');
  }

  const phone = payload.phone.trim();
  if (!phone) {
    errors.phone = msg('Enter recipient phone');
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = msg('Use 8–20 digits, optionally starting with +');
  }

  const address = payload.address.trim();
  if (!address) {
    errors.address = msg('Enter shipping address');
  } else if (address.length > 500) {
    errors.address = msg('Use up to 500 characters for shipping address');
  }

  const guestEmail = payload.guestEmail?.trim() || '';
  if (!isAuthenticated) {
    if (!guestEmail) {
      errors.guestEmail = msg('Enter your contact email');
    } else if (!EMAIL_PATTERN.test(guestEmail)) {
      errors.guestEmail = msg('Invalid email format');
    } else if (guestEmail.length > 255) {
      errors.guestEmail = msg('Email cannot exceed 255 characters');
    }
  } else if (guestEmail && !EMAIL_PATTERN.test(guestEmail)) {
    errors.guestEmail = msg('Invalid email format');
  }

  if (payload.note && payload.note.trim().length > 1000) {
    errors.note = msg('Notes cannot exceed 1000 characters');
  }

  return errors;
}

export function validateCancelReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (!trimmed) {
    return msg('Enter a cancellation reason');
  }
  if (trimmed.length > 500) {
    return msg('Reason cannot exceed 500 characters');
  }
  return null;
}

export function canRequestOrderReturn(statusCode?: string | null): boolean {
  return (statusCode || '').trim().toUpperCase() === 'DELIVERED';
}
