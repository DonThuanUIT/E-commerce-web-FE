import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { axiosInstance } from '../src/config/axios.ts';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import { createSizeRecommendationService } from '../src/features/measurements/services/sizeRecommendationService.ts';
import {
  describeFit,
  findProductSize,
  getSizeRecommendationErrorMessage,
  readMeasurementInput,
} from '../src/features/measurements/utils/sizeRecommendation.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

const recommendation = {
  productId: 'p1',
  recommendedSize: 'M',
  fitSummary: 'Kích cỡ phù hợp nhất',
  chestFit: 'PERFECT',
  waistFit: 'TIGHT',
  hipFit: 'NOT_SPECIFIED',
  advice: 'Có thể hơi ôm ở vòng eo.',
};
const measurements = {
  heightCm: 172,
  weightKg: 65,
  chest: 92,
  waist: 85,
  hip: null,
};

function ok(config, data) {
  return {
    data: { success: true, data, error: null },
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  };
}

function createService(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return createSizeRecommendationService(client);
}

test('fromSaved reads the recommendation for the saved measurements', async () => {
  const service = createService(async (config) => {
    assert.equal(config.method, 'get');
    assert.equal(config.url, '/v1/customer-measurements/recommendations/a%2Fb');
    return ok(config, recommendation);
  });
  assert.deepEqual(await service.fromSaved('a/b'), recommendation);
});

test('calculate posts the entered measurements', async () => {
  const service = createService(async (config) => {
    assert.equal(config.method, 'post');
    assert.equal(
      config.url,
      '/v1/customer-measurements/recommendations/p1/calculate',
    );
    assert.deepEqual(JSON.parse(config.data), measurements);
    return ok(config, recommendation);
  });
  assert.deepEqual(await service.calculate('p1', measurements), recommendation);
});

test('an empty success response is rejected', async () => {
  const service = createService(async (config) => ok(config, null));
  await assert.rejects(service.fromSaved('p1'), /Gợi ý kích cỡ không hợp lệ/);
});

test('only the calculate request leaves out the stored token', async () => {
  const previous = globalThis.window;
  globalThis.window = { localStorage: { getItem: () => 'expired' } };
  const sent = [];
  const adapter = async (config) => {
    sent.push(config.headers.Authorization);
    return ok(config, recommendation);
  };
  const previousAdapter = axiosInstance.defaults.adapter;
  axiosInstance.defaults.adapter = adapter;
  try {
    const service = createSizeRecommendationService(axiosInstance);
    await service.calculate('p1', measurements);
    await service.fromSaved('p1');
  } finally {
    axiosInstance.defaults.adapter = previousAdapter;
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
  assert.deepEqual(sent, [undefined, 'Bearer expired']);
});

test('readMeasurementInput turns blank fields into null', () => {
  const data = new FormData();
  for (const [key, value] of Object.entries(measurements))
    data.set(key, value === null ? ' ' : String(value));
  assert.deepEqual(readMeasurementInput(data), measurements);
});

test('describeFit leaves out areas the size chart does not cover', () => {
  assert.deepEqual(describeFit(recommendation), [
    { area: 'Ngực', label: 'Vừa vặn' },
    { area: 'Eo', label: 'Hơi ôm' },
  ]);
});

test('findProductSize matches the size option the product sells', () => {
  assert.equal(findProductSize(['s', ' M '], 'm'), ' M ');
  assert.equal(findProductSize(['S', 'L'], 'XL'), undefined);
});

test('errors are explained without exposing the server message', () => {
  const apiError = (status, code) =>
    new ApiRequestError({
      status,
      code,
      message: 'server message',
      timestamp: '2026-12-23T00:00:00Z',
      fieldErrors: [],
    });
  assert.match(
    getSizeRecommendationErrorMessage(apiError(404, 'SIZE_CHART_NOT_FOUND')),
    /chưa có bảng kích cỡ/,
  );
  assert.match(
    getSizeRecommendationErrorMessage(apiError(400, 'VALIDATION_ERROR')),
    /Số đo chưa hợp lệ/,
  );
  assert.match(getSizeRecommendationErrorMessage(new Error('x')), /thử lại/);
});
