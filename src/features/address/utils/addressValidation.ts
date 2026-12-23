import type { CreateAddressPayload } from '../types/addressType';

export type AddressFormErrors = Partial<
  Record<keyof CreateAddressPayload, string>
>;

const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;

/**
 * Validates customer delivery address fields matching CNWeb_BE
 * `CreateCustomerAddressCommand` constraints.
 */
export function validateAddressPayload(
  payload: CreateAddressPayload,
): AddressFormErrors {
  const errors: AddressFormErrors = {};

  const recipientName = payload.recipientName.trim();
  if (!recipientName) {
    errors.recipientName = 'Vui lòng nhập tên người nhận';
  } else if (recipientName.length > 255) {
    errors.recipientName = 'Tên người nhận tối đa 255 ký tự';
  }

  const phone = payload.phone.trim();
  if (!phone) {
    errors.phone = 'Vui lòng nhập số điện thoại';
  } else if (!PHONE_REGEX.test(phone)) {
    errors.phone =
      'Số điện thoại không hợp lệ (ví dụ: 0912345678 hoặc +84912345678)';
  }

  const province = payload.province.trim();
  if (!province) {
    errors.province = 'Vui lòng chọn tỉnh / thành phố';
  } else if (province.length > 255) {
    errors.province = 'Tỉnh / thành phố tối đa 255 ký tự';
  }

  const district = payload.district.trim();
  if (!district) {
    errors.district = 'Vui lòng chọn quận / huyện';
  } else if (district.length > 255) {
    errors.district = 'Quận / huyện tối đa 255 ký tự';
  }

  const ward = payload.ward.trim();
  if (!ward) {
    errors.ward = 'Vui lòng chọn phường / xã';
  } else if (ward.length > 255) {
    errors.ward = 'Phường / xã tối đa 255 ký tự';
  }

  const addressLine = payload.addressLine.trim();
  if (!addressLine) {
    errors.addressLine = 'Vui lòng nhập địa chỉ cụ thể';
  }

  return errors;
}

export function hasAddressErrors(errors: AddressFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
