import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findProvinceByName,
  normalizeDivisionName,
  VIETNAM_PROVINCES,
} from '../src/features/address/data/vietnamProvinces.ts';
import {
  hasAddressErrors,
  validateAddressPayload,
} from '../src/features/address/utils/addressValidation.ts';

test('validateAddressPayload passes for valid Vietnam phone and fields', () => {
  const errors = validateAddressPayload({
    recipientName: 'Nguyen Van A',
    phone: '0912345678',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    addressLine: '123 Le Loi',
    isDefault: true,
  });
  assert.equal(hasAddressErrors(errors), false);
});

test('validateAddressPayload accepts +84 format and rejects invalid phone', () => {
  const validIntl = validateAddressPayload({
    recipientName: 'Nguyen Van A',
    phone: '+84912345678',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    addressLine: '123 Le Loi',
  });
  assert.equal(hasAddressErrors(validIntl), false);

  const invalid = validateAddressPayload({
    recipientName: '',
    phone: '12345',
    province: '',
    district: '',
    ward: '',
    addressLine: '',
  });
  assert.equal(hasAddressErrors(invalid), true);
  assert.ok(invalid.recipientName);
  assert.ok(invalid.phone);
  assert.ok(invalid.province);
  assert.ok(invalid.district);
  assert.ok(invalid.ward);
  assert.ok(invalid.addressLine);
});

test('vietnamProvinces contains all 63 provinces with districts and wards', () => {
  assert.equal(VIETNAM_PROVINCES.length, 63);
  for (const province of VIETNAM_PROVINCES) {
    assert.ok(province.code);
    assert.ok(province.name);
    assert.ok(province.districts.length > 0);
  }
  const hcm = findProvinceByName('TP. Hồ Chí Minh');
  assert.ok(hcm);
  assert.equal(hcm.code, '79');
  assert.ok(hcm.districts.length >= 20);
  assert.equal(
    normalizeDivisionName('Thành phố Hồ Chí Minh'),
    normalizeDivisionName('TP. Ho Chi Minh'),
  );
});
