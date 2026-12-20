import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { setupResponseInterceptor } from '../src/config/interceptors/responseInterceptor.ts';
import {
  LOW_STOCK_PAGE_SIZE,
  createReorderLevelService,
} from '../src/features/inventory/services/reorderLevelService.ts';
import {
  MAX_REORDER_LEVEL,
  getReorderLevelErrorMessage,
  getStockStatus,
  parseReorderLevel,
} from '../src/features/inventory/utils/reorderLevel.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';

function createMockClient(adapter) {
  const client = axios.create({ adapter, baseURL: '/api' });
  setupResponseInterceptor(client);
  return client;
}

function apiError(status, code) {
  return new ApiRequestError({
    status,
    code,
    message: 'server message',
    timestamp: '2026-12-20T00:00:00Z',
    fieldErrors: [],
  });
}

test('getStockStatus matches the backend below-threshold rule', () => {
  assert.equal(getStockStatus(0, 10), 'OUT');
  assert.equal(getStockStatus(0, 0), 'OUT');
  assert.equal(getStockStatus(9, 10), 'LOW');
  assert.equal(getStockStatus(10, 10), 'OK');
  assert.equal(getStockStatus(5, 0), 'OK');
});

test('parseReorderLevel accepts integers from 0 to the backend maximum', () => {
  assert.deepEqual(parseReorderLevel('0'), { value: 0 });
  assert.deepEqual(parseReorderLevel(' 25 '), { value: 25 });
  assert.deepEqual(parseReorderLevel(String(MAX_REORDER_LEVEL)), {
    value: MAX_REORDER_LEVEL,
  });
  for (const raw of ['', '  ', '-1', '1.5', 'abc', '1e3']) {
    assert.ok('error' in parseReorderLevel(raw), raw);
  }
  assert.ok('error' in parseReorderLevel(String(MAX_REORDER_LEVEL + 1)));
});

test('getReorderLevelErrorMessage explains common failures in Vietnamese', () => {
  assert.match(
    getReorderLevelErrorMessage(apiError(404, 'INVENTORY_NOT_FOUND')),
    /chưa có bản ghi tồn kho/,
  );
  assert.match(
    getReorderLevelErrorMessage(apiError(403, 'ACCESS_DENIED')),
    /không có quyền/,
  );
  assert.match(
    getReorderLevelErrorMessage(apiError(400, 'VALIDATION_FAILED')),
    /từ 0 đến/,
  );
  assert.match(getReorderLevelErrorMessage(new Error('x')), /thử lại/);
});

test('listLowStock requests one page of low-stock variants', async () => {
  const page = {
    items: [
      {
        variantId: 'v1',
        sku: 'POLO-M',
        productId: 'p1',
        productName: 'Áo Polo',
        options: 'Đen / M',
        onHand: 2,
        reserved: 1,
        reorderLevel: 10,
        shortage: 8,
      },
    ],
    page: 1,
    size: LOW_STOCK_PAGE_SIZE,
    totalElements: 11,
    totalPages: 2,
    first: false,
    last: true,
  };
  const service = createReorderLevelService(
    createMockClient(async (config) => {
      assert.equal(config.method, 'get');
      assert.equal(config.url, '/v1/admin/inventory/low-stock');
      assert.deepEqual(config.params, { page: 1, size: LOW_STOCK_PAGE_SIZE });
      return {
        config,
        data: { success: true, data: page, error: null },
        status: 200,
        headers: {},
      };
    }),
  );
  assert.deepEqual(await service.listLowStock(1), page);
});

test('updateReorderLevel patches the variant threshold', async () => {
  const level = {
    variantId: 'v1',
    onHand: 2,
    reserved: 1,
    reorderLevel: 5,
    belowReorderLevel: true,
  };
  const service = createReorderLevelService(
    createMockClient(async (config) => {
      assert.equal(config.method, 'patch');
      assert.equal(config.url, '/v1/admin/inventory/v1/reorder-level');
      assert.deepEqual(JSON.parse(config.data), { reorderLevel: 5 });
      return {
        config,
        data: { success: true, data: level, error: null },
        status: 200,
        headers: {},
      };
    }),
  );
  assert.deepEqual(await service.updateReorderLevel('v1', 5), level);
});

test('updateReorderLevel rejects a missing inventory row as ApiRequestError', async () => {
  const service = createReorderLevelService(
    createMockClient(async (config) => ({
      config,
      data: {
        success: false,
        data: null,
        error: {
          status: 404,
          code: 'INVENTORY_NOT_FOUND',
          message: 'No inventory record for variant v1',
          timestamp: '2026-12-20T00:00:00Z',
          path: '/api/v1/admin/inventory/v1/reorder-level',
          fieldErrors: [],
        },
      },
      status: 404,
      headers: {},
    })),
  );
  await assert.rejects(
    service.updateReorderLevel('v1', 5),
    (error) =>
      error instanceof ApiRequestError &&
      error.code === 'INVENTORY_NOT_FOUND' &&
      /chưa có bản ghi/.test(getReorderLevelErrorMessage(error)),
  );
});
