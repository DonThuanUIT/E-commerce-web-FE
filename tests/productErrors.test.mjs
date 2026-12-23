import './englishLocale.mjs';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import axios from 'axios';
import { staffAxios } from '../src/features/staffAuth/services/staffAxios.ts';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { productAdminService } from '../src/features/product/services/productAdminService.ts';
import {
  getProductFormFailure,
  getSizeChartUpdateMessage,
} from '../src/features/product/utils/productErrors.ts';

const command = {
  categoryId: '11111111-1111-1111-1111-111111111111',
  name: 'Polo',
  slug: 'polo',
  basePrice: 299000,
  images: [],
  variants: [{ sku: 'POLO-M', price: 299000, attributes: [] }],
};

function failure(code, status = 400, fieldErrors = []) {
  return new ApiRequestError({
    code,
    status,
    message: 'Thông báo từ máy chủ',
    timestamp: '',
    fieldErrors,
  });
}

test('US-31 HTTP errors through either service write produce actionable English copy', async () => {
  for (const [status, code, feedback] of [
    [409, 'PRODUCT_SLUG_CONFLICT', /slug.*already in use/],
    [409, 'PRODUCT_SKU_CONFLICT', /SKU conflicts/],
    [404, 'CATEGORY_NOT_FOUND', /category.*no longer available/],
    [404, 'SIZE_CHART_NOT_FOUND', /size chart.*no longer available/],
    [400, 'INVALID_ATTRIBUTE_VALUE', /size or color.*invalid/],
    [404, 'PRODUCT_NOT_FOUND', /product could not be found/],
    [409, 'PRODUCT_ALREADY_ACTIVE', /already active/],
    [400, 'PRODUCT_INVALID_STATUS_TRANSITION', /current status/],
    [400, 'PRODUCT_NO_ACTIVE_VARIANT', /at least one active variant/],
  ]) {
    staffAxios.defaults.adapter = async (config) => {
      throw new axios.AxiosError(
        'Request failed',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        {
          config,
          status,
          statusText: '',
          headers: {},
          data: {
            success: false,
            data: null,
            error: {
              status,
              code,
              message: 'Thông báo máy chủ',
              timestamp: '',
              fieldErrors: [],
            },
          },
        },
      );
    };
    for (const [operation, write] of [
      ['create', () => productAdminService.createProduct(command)],
      ['publish', () => productAdminService.publishProduct('saved-product')],
    ])
      await assert.rejects(write(), (error) => {
        assert.ok(error instanceof ApiRequestError);
        assert.match(getProductFormFailure(error, operation).message, feedback);
        return true;
      });
  }
});

test('slug/category conflicts identify known fields while SKU conflicts never guess a row', () => {
  const slugFailure = getProductFormFailure(failure('PRODUCT_SLUG_CONFLICT'));
  assert.deepEqual(slugFailure.fieldErrors, { slug: slugFailure.message });
  const categoryFailure = getProductFormFailure(failure('CATEGORY_NOT_FOUND'));
  assert.deepEqual(categoryFailure.fieldErrors, {
    categoryId: categoryFailure.message,
  });
  for (const code of ['PRODUCT_SKU_CONFLICT', 'INVALID_ATTRIBUTE_VALUE']) {
    const sectionFailure = getProductFormFailure(failure(code));
    assert.deepEqual(sectionFailure.fieldErrors, {
      variants: sectionFailure.message,
    });
    const indexed = [
      { field: 'variants[2].sku', message: 'SKU already exists' },
      {
        field: 'variants[2].attributes[1].attributeValueId',
        message: 'Value does not belong to this attribute',
      },
    ];
    assert.deepEqual(
      getProductFormFailure(failure(code, 400, indexed)).fieldErrors,
      Object.fromEntries(indexed.map(({ field, message }) => [field, message])),
    );
  }
  const specific = [{ field: 'slug', message: 'Use a different slug' }];
  assert.equal(
    getProductFormFailure(failure('PRODUCT_SLUG_CONFLICT', 409, specific))
      .fieldErrors.slug,
    'Use a different slug',
  );
});

test('validation preserves exact scalar, gallery and indexed variant paths for either write', () => {
  const fieldErrors = [
    { field: 'name', message: 'Name is required' },
    { field: 'images[1].imageUrl', message: 'URL is required' },
    { field: 'variants[0].price', message: 'Price is invalid' },
    { field: 'variants[1].sku', message: 'SKU is required' },
  ];
  for (const operation of ['create', 'publish']) {
    const result = getProductFormFailure(
      failure('VALIDATION_ERROR', 400, fieldErrors),
      operation,
    );
    assert.equal(result.message, 'Please review the highlighted fields.');
    assert.deepEqual(
      result.fieldErrors,
      Object.fromEntries(
        fieldErrors.map(({ field, message }) => [field, message]),
      ),
    );
  }
});

test('HTTP auth statuses take precedence over business codes for both writes', () => {
  for (const operation of ['create', 'publish']) {
    const unauthorized = getProductFormFailure(
      failure('PRODUCT_NOT_FOUND', 401),
      operation,
    );
    assert.equal(
      unauthorized.message,
      'Sign in with a staff account to create or publish products.',
    );
    assert.equal(
      getProductFormFailure(failure('PRODUCT_NOT_FOUND', 403), operation)
        .message,
      'Your staff account does not have permission to create or publish products.',
    );
  }
});

test('unknown and unexpected errors use an operation-specific fallback without diagnostics', () => {
  for (const operation of ['create', 'publish'])
    for (const error of [
      new Error('Private diagnostic'),
      null,
      failure('UNRECOGNIZED_CODE', 500),
      failure('toString', 500),
    ])
      assert.equal(
        getProductFormFailure(error, operation).message,
        `Unable to ${operation} the product. Please try again.`,
      );
});

const originalAdapter = staffAxios.defaults.adapter;
afterEach(() => {
  staffAxios.defaults.adapter = originalAdapter;
});

test('publish failures from the real service map envelopes and preserve indexed feedback', async () => {
  const fieldErrors = [
    { field: 'variants[1].sku', message: 'Invalid saved SKU' },
  ];
  staffAxios.defaults.adapter = async (config) => {
    assert.equal(config.url, '/v1/admin/products/saved-product/publish');
    assert.equal(config.data, undefined);
    return {
      config,
      status: 200,
      statusText: '',
      headers: {},
      data: {
        success: false,
        data: null,
        error: {
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Thông báo từ máy chủ',
          timestamp: '',
          fieldErrors,
        },
      },
    };
  };
  await assert.rejects(
    productAdminService.publishProduct('saved-product'),
    (error) => {
      assert.deepEqual(getProductFormFailure(error, 'publish'), {
        message: 'Please review the highlighted fields.',
        fieldErrors: { 'variants[1].sku': 'Invalid saved SKU' },
      });
      return true;
    },
  );
});

test('transport codes used by the interceptor show English network/timeout copy', async () => {
  for (const code of [
    'NETWORK_ERROR',
    'ERR_NETWORK',
    'ECONNABORTED',
    'ETIMEDOUT',
  ]) {
    staffAxios.defaults.adapter = async () => {
      throw new axios.AxiosError('Private connection details', code);
    };
    await assert.rejects(
      productAdminService.publishProduct('saved'),
      (error) => {
        assert.equal(error.status, 0);
        assert.equal(
          getProductFormFailure(error, 'publish').message,
          ['ECONNABORTED', 'ETIMEDOUT'].includes(code)
            ? 'The request timed out. Please try again.'
            : 'Unable to connect to the server. Please try again.',
        );
        return true;
      },
    );
  }
});

test('size chart update failures get their own copy and hide diagnostics', () => {
  for (const [code, status, feedback] of [
    ['SIZE_CHART_NOT_FOUND', 404, /size chart no longer exists/],
    ['PRODUCT_NOT_FOUND', 404, /product no longer exists/],
    ['UNAUTHORIZED', 401, /Sign in with a staff account/],
    ['TOKEN_EXPIRED', 401, /Sign in with a staff account/],
    ['FORBIDDEN', 403, /does not have permission/],
    ['ERR_NETWORK', 0, /Unable to connect/],
  ])
    assert.match(getSizeChartUpdateMessage(failure(code, status)), feedback);
  for (const error of [
    new Error('Private diagnostic'),
    null,
    failure('INTERNAL_ERROR', 500),
    failure('toString', 500),
  ])
    assert.equal(
      getSizeChartUpdateMessage(error),
      'Unable to update the size chart. Please try again.',
    );
});
