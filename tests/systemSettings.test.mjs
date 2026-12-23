import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  createAdminSystemSettingsService,
  createStoreSettingsService,
} from '../src/features/systemSettings/services/systemSettingsService.ts';
import {
  amountUntilFreeShipping,
  calculateShippingFee,
  describeShippingFee,
  hasSystemSettingsChanges,
  toSystemSettingsFormValues,
  toUpdateSystemSettingsPayload,
  validateSystemSettingsForm,
} from '../src/features/systemSettings/utils/systemSettingsHelpers.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

const SAVED = {
  defaultShippingFee: 30000,
  freeShippingThreshold: 500000,
  returnWindowDays: 14,
  orderReservationMinutes: 15,
  qrPaymentEnabled: true,
  paymentGateway: {
    provider: 'SEPAY_SANDBOX',
    credentialsConfigured: true,
    qrPaymentAvailable: true,
  },
  updatedAt: '2026-12-19T10:00:00Z',
};

function createMockClient(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return client;
}

function jsonResponse(config, data, status = 200) {
  return { config, data, status, statusText: 'OK', headers: {} };
}

test('calculateShippingFee mirrors the server: flat fee below the threshold, free from it', () => {
  const policy = { defaultShippingFee: 30000, freeShippingThreshold: 500000 };
  assert.equal(calculateShippingFee(499999, policy), 30000);
  assert.equal(calculateShippingFee(500000, policy), 0);
  assert.equal(
    calculateShippingFee(9_000_000, { ...policy, freeShippingThreshold: 0 }),
    30000,
  );
  assert.equal(
    calculateShippingFee(1000, { ...policy, defaultShippingFee: 0 }),
    0,
  );
});

test('describeShippingFee states only the fee and threshold that apply', () => {
  const describe = (defaultShippingFee, freeShippingThreshold) =>
    describeShippingFee({ defaultShippingFee, freeShippingThreshold }).replace(
      /\u00a0/g,
      ' ',
    );
  assert.equal(describe(0, 500000), 'Miễn phí giao hàng.');
  assert.equal(describe(30000, 0), 'Phí giao hàng 30.000 ₫.');
  assert.equal(
    describe(30000, 500000),
    'Phí giao hàng 30.000 ₫. Miễn phí cho đơn từ 500.000 ₫.',
  );
});

test('amountUntilFreeShipping reports the gap only when a fee and threshold apply', () => {
  const policy = { defaultShippingFee: 30000, freeShippingThreshold: 500000 };
  assert.equal(amountUntilFreeShipping(350000, policy), 150000);
  assert.equal(amountUntilFreeShipping(500000, policy), null);
  assert.equal(
    amountUntilFreeShipping(1000, { ...policy, freeShippingThreshold: 0 }),
    null,
  );
  assert.equal(
    amountUntilFreeShipping(1000, { ...policy, defaultShippingFee: 0 }),
    null,
  );
});

test('validateSystemSettingsForm enforces whole numbers within server limits', () => {
  const valid = toSystemSettingsFormValues(SAVED);
  assert.deepEqual(validateSystemSettingsForm(valid), {});

  const errors = validateSystemSettingsForm({
    defaultShippingFee: '',
    freeShippingThreshold: '12.5',
    returnWindowDays: '0',
    orderReservationMinutes: '1441',
    qrPaymentEnabled: false,
  });
  assert.match(errors.defaultShippingFee, /bắt buộc/);
  assert.match(errors.freeShippingThreshold, /số nguyên/);
  assert.match(errors.returnWindowDays, /từ 1 ngày đến 90 ngày/);
  assert.match(errors.orderReservationMinutes, /từ 5 phút đến 1\.440 phút/);
});

test('form helpers detect changes and build the request body', () => {
  const values = toSystemSettingsFormValues(SAVED);
  assert.equal(hasSystemSettingsChanges(values, SAVED), false);
  assert.equal(
    hasSystemSettingsChanges({ ...values, qrPaymentEnabled: false }, SAVED),
    true,
  );
  assert.equal(
    hasSystemSettingsChanges({ ...values, returnWindowDays: ' 14 ' }, SAVED),
    false,
  );
  assert.deepEqual(
    toUpdateSystemSettingsPayload({ ...values, defaultShippingFee: ' 25000 ' }),
    {
      defaultShippingFee: 25000,
      freeShippingThreshold: 500000,
      returnWindowDays: 14,
      orderReservationMinutes: 15,
      qrPaymentEnabled: true,
    },
  );
});

test('admin service reads and saves settings on /v1/admin/settings', async () => {
  const calls = [];
  const client = createMockClient(async (config) => {
    calls.push({ method: config.method, url: config.url, data: config.data });
    return jsonResponse(config, { success: true, data: SAVED });
  });
  const service = createAdminSystemSettingsService(client);

  assert.deepEqual(await service.getSettings(), SAVED);
  const payload = toUpdateSystemSettingsPayload(
    toSystemSettingsFormValues(SAVED),
  );
  assert.deepEqual(await service.updateSettings(payload), SAVED);

  assert.equal(calls[0].method, 'get');
  assert.equal(calls[0].url, '/v1/admin/settings');
  assert.equal(calls[1].method, 'put');
  assert.deepEqual(JSON.parse(calls[1].data), payload);
});

test('admin service surfaces server field errors as ApiRequestError', async () => {
  const client = createMockClient(async (config) => {
    const response = jsonResponse(
      config,
      {
        success: false,
        data: null,
        error: {
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          timestamp: '2026-12-19T10:00:00Z',
          path: '/api/v1/admin/settings',
          fieldErrors: [
            {
              field: 'returnWindowDays',
              message: 'Hạn đổi trả tối đa 90 ngày',
            },
          ],
        },
      },
      400,
    );
    throw new axios.AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      config,
      null,
      response,
    );
  });
  const service = createAdminSystemSettingsService(client);

  await assert.rejects(
    () =>
      service.updateSettings({
        defaultShippingFee: 0,
        freeShippingThreshold: 0,
        returnWindowDays: 91,
        orderReservationMinutes: 15,
        qrPaymentEnabled: true,
      }),
    (error) => {
      assert.ok(error instanceof ApiRequestError);
      assert.equal(error.status, 400);
      assert.equal(error.fieldErrors[0].field, 'returnWindowDays');
      return true;
    },
  );
});

test('store settings service reads the public policy', async () => {
  const policy = {
    defaultShippingFee: 30000,
    freeShippingThreshold: 500000,
    returnWindowDays: 7,
    orderReservationMinutes: 15,
    qrPaymentAvailable: false,
  };
  const client = createMockClient(async (config) => {
    assert.equal(config.url, '/v1/store-settings');
    return jsonResponse(config, { success: true, data: policy });
  });

  assert.deepEqual(
    await createStoreSettingsService(client).getStoreSettings(),
    policy,
  );
});
