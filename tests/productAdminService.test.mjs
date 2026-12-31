import './englishLocale.mjs';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import axios from 'axios';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { productAdminService } from '../src/features/product/services/productAdminService.ts';
import { categoryService } from '../src/features/product/services/categoryService.ts';

const originalAdapter = staffAxios.defaults.adapter;
afterEach(() => {
  staffAxios.defaults.adapter = originalAdapter;
});

const productId = '8f4780b8-717a-4423-8447-e2aca79e755e';
const categoryId = '1d9d09be-b086-4fde-adfb-6da0be8b3b16';
const attributeId = '00d5db1d-b215-4897-bf0c-17e9e17912a6';
const valueId = '9ff3e66b-0210-41bb-a70e-10f4f3426cb4';
const command = {
  categoryId,
  name: ' Áo polo cotton ',
  slug: 'ao-polo-cotton',
  description: null,
  material: 'Cotton',
  basePrice: 0,
  images: [{ imageUrl: 'https://example.com/polo.jpg', isPrimary: false }],
  variants: [
    {
      sku: ' POLO-M ',
      price: 0,
      compareAtPrice: -1,
      imageUrl: '',
      attributes: [{ attributeId, attributeValueId: valueId }],
    },
  ],
};
const draft = {
  id: productId,
  name: command.name,
  slug: command.slug,
  description: null,
  material: 'Cotton',
  basePrice: 0,
  status: 2,
  categoryId,
  sizeChartId: null,
  images: [
    {
      id: 'ce1aaec3-8d40-4681-b694-9d954063a8f5',
      ...command.images[0],
      displayOrder: 0,
    },
  ],
  variants: [
    {
      id: 'df30d0ef-b36a-4635-bc70-dbb595ac053b',
      ...command.variants[0],
      isActive: true,
      attributes: [
        {
          attributeId,
          attributeName: 'Kích cỡ',
          valueId,
          value: 'M',
          colorHex: null,
        },
      ],
    },
  ],
};

function response(config, data, status = 200) {
  return { config, data, status, statusText: '', headers: {} };
}

function failure(config, status, code, fieldErrors = []) {
  return {
    success: false,
    data: null,
    error: {
      status,
      code,
      message: 'Product operation failed',
      timestamp: '2026-10-24T00:00:00Z',
      path: `/api${config.url}`,
      fieldErrors,
    },
  };
}

test('createProduct sends the command unchanged and unwraps a 201 DRAFT', async () => {
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'post');
    assert.equal(config.url, '/v1/admin/products');
    assert.deepEqual(JSON.parse(config.data), command);
    assert.equal('sizeChartId' in JSON.parse(config.data), false);
    return response(config, { success: true, data: draft, error: null }, 201);
  };

  const result = await productAdminService.createProduct(command);
  assert.deepEqual(result, draft);
  assert.equal(result.variants[0].attributes[0].valueId, valueId);
  assert.equal('attributeValueId' in result.variants[0].attributes[0], false);
  assert.equal('availableStock' in result.variants[0], false);
});

test('createProduct preserves empty images/attributes and an explicit size chart', async () => {
  const minimal = {
    ...command,
    sizeChartId: 'aa72d384-41b0-494b-8f66-8ba70cb39117',
    images: [],
    variants: [{ sku: 'PLAIN', price: 0, attributes: [] }],
  };
  staffAxios.defaults.adapter = async (config) => {
    assert.deepEqual(JSON.parse(config.data), minimal);
    return response(config, { success: true, data: draft, error: null }, 201);
  };
  await productAdminService.createProduct(minimal);
});

test('publishProduct posts without a body and unwraps ACTIVE detail', async () => {
  const active = { ...draft, status: 1 };
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'post');
    assert.equal(config.url, `/v1/admin/products/${productId}/publish`);
    assert.equal(config.data, undefined);
    return response(config, { success: true, data: active, error: null });
  };
  assert.deepEqual(await productAdminService.publishProduct(productId), active);
});

test('listProducts sends search and paging and unwraps the page', async () => {
  const params = { keyword: 'polo', page: 1, size: 20 };
  const page = {
    items: [
      {
        id: productId,
        name: 'Áo polo',
        slug: 'ao-polo',
        status: 2,
        sizeChartId: null,
        sizeChartName: null,
      },
    ],
    page: 1,
    size: 20,
    totalElements: 21,
    totalPages: 2,
    first: false,
    last: true,
  };
  const { signal } = new AbortController();
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'get');
    assert.equal(config.url, '/v1/admin/products');
    assert.deepEqual(config.params, params);
    assert.equal(config.signal, signal);
    return response(config, { success: true, data: page, error: null });
  };
  assert.deepEqual(
    await productAdminService.listProducts(params, signal),
    page,
  );
});

test('updateSizeChart sends the chart, and an explicit null to clear it', async () => {
  for (const sizeChartId of ['aa72d384-41b0-494b-8f66-8ba70cb39117', null]) {
    staffAxios.defaults.adapter = async (config) => {
      assert.equal(config.method, 'put');
      assert.equal(config.url, `/v1/admin/products/${productId}/size-chart`);
      assert.deepEqual(JSON.parse(config.data), { sizeChartId });
      return response(config, {
        success: true,
        data: { ...draft, sizeChartId },
        error: null,
      });
    };
    const saved = await productAdminService.updateSizeChart(
      productId,
      sizeChartId,
    );
    assert.equal(saved.sizeChartId, sizeChartId);
  }
});

test('getAdminCategoryTree retains nested inactive categories and accepts empty trees', async () => {
  const child = {
    id: 'child-category',
    parentId: categoryId,
    name: 'Polo',
    slug: 'polo',
    imageUrl: null,
    sortOrder: 0,
    isActive: false,
    children: [],
  };
  const tree = [
    { ...child, id: categoryId, parentId: null, children: [child] },
  ];
  for (const data of [tree, []]) {
    staffAxios.defaults.adapter = async (config) => {
      assert.equal(config.method, 'get');
      assert.equal(config.url, '/v1/admin/categories/tree');
      return response(config, { success: true, data, error: null });
    };
    assert.deepEqual(await categoryService.getAdminCategoryTree(), data);
  }
});

const operations = [
  ['create', () => productAdminService.createProduct(command)],
  ['publish', () => productAdminService.publishProduct(productId)],
  ['categories', () => categoryService.getAdminCategoryTree()],
  ['list', () => productAdminService.listProducts({ page: 0, size: 20 })],
  ['size chart', () => productAdminService.updateSizeChart(productId, null)],
];

for (const [name, operation] of operations) {
  test(`${name} propagates validation field paths from HTTP and 200 failure envelopes`, async () => {
    const fieldErrors = [
      { field: 'variants[0].sku', message: 'must not be blank' },
      { field: 'images[0].imageUrl', message: 'must not be blank' },
    ];
    for (const httpStatus of [400, 200]) {
      staffAxios.defaults.adapter = async (config) => {
        const payload = failure(config, 400, 'VALIDATION_ERROR', fieldErrors);
        const result = response(config, payload, httpStatus);
        if (httpStatus === 200) return result;
        throw new axios.AxiosError(
          'Bad request',
          'ERR_BAD_REQUEST',
          config,
          undefined,
          result,
        );
      };
      await assert.rejects(operation(), (error) => {
        assert.ok(error instanceof ApiRequestError);
        assert.equal(error.status, 400);
        assert.equal(error.code, 'VALIDATION_ERROR');
        assert.equal(error.message, 'Product operation failed');
        assert.deepEqual(error.fieldErrors, fieldErrors);
        return true;
      });
    }
  });

  test(`${name} rejects missing success data with an informative fallback`, async () => {
    for (const data of [
      null,
      undefined,
      { success: true, data: null, error: null },
    ]) {
      staffAxios.defaults.adapter = async (config) => response(config, data);
      await assert.rejects(operation(), /Failed to/);
    }
  });
}

for (const [status, code, operation] of [
  [401, 'UNAUTHORIZED', operations[0][1]],
  [403, 'FORBIDDEN', operations[1][1]],
  [404, 'CATEGORY_NOT_FOUND', operations[0][1]],
  [404, 'SIZE_CHART_NOT_FOUND', operations[0][1]],
  [409, 'PRODUCT_SLUG_CONFLICT', operations[0][1]],
  [409, 'PRODUCT_SKU_CONFLICT', operations[0][1]],
  [400, 'INVALID_ATTRIBUTE_VALUE', operations[0][1]],
  [404, 'PRODUCT_NOT_FOUND', operations[1][1]],
  [409, 'PRODUCT_ALREADY_ACTIVE', operations[1][1]],
  [400, 'PRODUCT_INVALID_STATUS_TRANSITION', operations[1][1]],
  [400, 'PRODUCT_NO_ACTIVE_VARIANT', operations[1][1]],
]) {
  test(`preserves ${status} ${code} as ApiRequestError`, async () => {
    staffAxios.defaults.adapter = async (config) => {
      throw new axios.AxiosError(
        'Request failed',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        response(config, failure(config, status, code), status),
      );
    };
    await assert.rejects(operation(), (error) => {
      assert.ok(error instanceof ApiRequestError);
      assert.equal(error.status, status);
      assert.equal(error.code, code);
      assert.deepEqual(error.fieldErrors, []);
      return true;
    });
  });
}

test('createProduct propagates normalized transport errors', async () => {
  staffAxios.defaults.adapter = async () => {
    throw new axios.AxiosError('Private network details', 'ERR_NETWORK');
  };
  await assert.rejects(productAdminService.createProduct(command), (error) => {
    assert.ok(error instanceof ApiRequestError);
    assert.equal(error.code, 'ERR_NETWORK');
    assert.equal(error.status, 0);
    assert.equal(error.message.includes('Private'), false);
    return true;
  });
});

test('getAdminCategoryTree forwards AbortSignal and preserves cancellation', async () => {
  const controller = new AbortController();
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.signal, controller.signal);
    controller.abort();
    return response(config, { success: true, data: [], error: null });
  };
  await assert.rejects(
    categoryService.getAdminCategoryTree(controller.signal),
    (error) => axios.isCancel(error),
  );
});

test('admin requests carry the staff token instead of the customer token', async (t) => {
  const tokens = {
    staff_access_token: 'staff-token',
    customer_access_token: 'customer-token',
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => tokens[key] ?? null },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  for (const [, operation] of operations) {
    let authorization;
    staffAxios.defaults.adapter = async (config) => {
      authorization = config.headers.Authorization;
      return response(config, { success: true, data: [], error: null });
    };
    await operation();
    assert.equal(authorization, 'Bearer staff-token');
  }
});

test('getProduct, updateProduct, updateProductStatus, and deleteProduct match admin endpoints', async () => {
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'get');
    assert.equal(config.url, `/v1/admin/products/${productId}`);
    return response(config, { success: true, data: draft, error: null });
  };
  assert.deepEqual(await productAdminService.getProduct(productId), draft);

  const patchCommand = {
    name: 'Áo polo cập nhật',
    slug: 'ao-polo-cap-nhat',
    categoryId,
    sizeChartId: null,
    basePrice: 250000,
    material: 'Cotton 100%',
    description: 'Mô tả mới',
    variants: [
      {
        id: draft.variants[0].id,
        price: 250000,
        compareAtPrice: null,
        active: true,
      },
    ],
  };
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'put');
    assert.equal(config.url, `/v1/admin/products/${productId}`);
    assert.deepEqual(JSON.parse(config.data), patchCommand);
    return response(config, {
      success: true,
      data: { ...draft, name: patchCommand.name },
      error: null,
    });
  };
  const updated = await productAdminService.updateProduct(
    productId,
    patchCommand,
  );
  assert.equal(updated.name, patchCommand.name);

  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'patch');
    assert.equal(config.url, `/v1/admin/products/${productId}/status`);
    assert.deepEqual(JSON.parse(config.data), { status: 3 });
    return response(config, {
      success: true,
      data: { ...draft, status: 3 },
      error: null,
    });
  };
  assert.equal(
    (await productAdminService.updateProductStatus(productId, 3)).status,
    3,
  );

  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.method, 'delete');
    assert.equal(config.url, `/v1/admin/products/${productId}`);
    return response(config, { success: true, data: null, error: null });
  };
  await productAdminService.deleteProduct(productId);
});
