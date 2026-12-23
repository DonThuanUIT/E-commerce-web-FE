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

test('US-31 HTTP errors through either service write produce actionable Vietnamese copy', async () => {
  for (const [status, code, feedback] of [
    [409, 'PRODUCT_SLUG_CONFLICT', /Slug.*đã được dùng/],
    [409, 'PRODUCT_SKU_CONFLICT', /SKU bị trùng/],
    [404, 'CATEGORY_NOT_FOUND', /Danh mục.*không còn/],
    [404, 'SIZE_CHART_NOT_FOUND', /Bảng size.*không còn/],
    [400, 'INVALID_ATTRIBUTE_VALUE', /Size hoặc màu.*không hợp lệ/],
    [404, 'PRODUCT_NOT_FOUND', /Không tìm thấy sản phẩm/],
    [409, 'PRODUCT_ALREADY_ACTIVE', /đang được bán/],
    [400, 'PRODUCT_INVALID_STATUS_TRANSITION', /trạng thái hiện tại/],
    [400, 'PRODUCT_NO_ACTIVE_VARIANT', /ít nhất một biến thể đang bán/],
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
    assert.equal(result.message, 'Vui lòng kiểm tra các ô được đánh dấu.');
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
      'Vui lòng đăng nhập bằng tài khoản nhân viên để tạo hoặc đăng bán sản phẩm.',
    );
    assert.equal(
      getProductFormFailure(failure('PRODUCT_NOT_FOUND', 403), operation)
        .message,
      'Tài khoản của bạn không có quyền tạo hoặc đăng bán sản phẩm.',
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
        `Không thể ${operation === 'create' ? 'tạo' : 'đăng bán'} sản phẩm. Vui lòng thử lại.`,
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
        message: 'Vui lòng kiểm tra các ô được đánh dấu.',
        fieldErrors: { 'variants[1].sku': 'Invalid saved SKU' },
      });
      return true;
    },
  );
});

test('transport codes used by the interceptor show Vietnamese network/timeout copy', async () => {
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
            ? 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.'
            : 'Không kết nối được máy chủ. Vui lòng thử lại.',
        );
        return true;
      },
    );
  }
});

test('size chart update failures get their own copy and hide diagnostics', () => {
  for (const [code, status, feedback] of [
    ['SIZE_CHART_NOT_FOUND', 404, /Bảng size.*không còn.*chọn bảng khác/],
    ['PRODUCT_NOT_FOUND', 404, /Sản phẩm này không còn/],
    ['UNAUTHORIZED', 401, /đăng nhập bằng tài khoản nhân viên/],
    ['TOKEN_EXPIRED', 401, /đăng nhập bằng tài khoản nhân viên/],
    ['FORBIDDEN', 403, /không có quyền/],
    ['ERR_NETWORK', 0, /Không kết nối được/],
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
      'Không thể đổi bảng size. Vui lòng thử lại.',
    );
});
