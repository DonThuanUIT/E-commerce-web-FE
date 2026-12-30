import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiRequestError } from '../src/shared/api/apiRequestError.ts';
import { addToCartErrorMessage } from '../src/features/cart/utils/cartErrors.ts';
import { localizeApiError } from '../src/shared/api/localizeApiError.ts';

function apiError(code, message, status = 400) {
  return new ApiRequestError({
    status,
    code,
    message,
    timestamp: '2026-12-27T00:00:00Z',
    path: '/api/v1/test',
    fieldErrors: [],
  });
}

test('BUG-10: localizes all 7 reported backend English error codes into Vietnamese', () => {
  assert.equal(
    localizeApiError(
      apiError(
        'INVALID_PRICE_RANGE',
        'Minimum price must not be greater than maximum price',
        400,
      ),
    ),
    'Giá tối thiểu không được lớn hơn giá tối đa.',
  );
  assert.equal(
    localizeApiError(
      apiError(
        'PRODUCT_NOT_FOUND',
        'Product not found with slug: khong-co',
        404,
      ),
    ),
    'Không tìm thấy sản phẩm hoặc sản phẩm hiện không còn kinh doanh.',
  );
  assert.equal(
    localizeApiError(
      apiError(
        'CATEGORY_NOT_FOUND',
        'Category not found with slug: khong-co-danh-muc',
        404,
      ),
    ),
    'Không tìm thấy danh mục hoặc danh mục hiện không khả dụng.',
  );
  assert.equal(
    localizeApiError(
      apiError('INVALID_CREDENTIALS', 'Invalid email or password', 401),
    ),
    'Email hoặc mật khẩu không chính xác.',
  );
  assert.equal(
    localizeApiError(
      apiError('INSUFFICIENT_STOCK', 'Not enough stock for SKU-01', 409),
    ),
    'Số lượng tồn kho không đủ cho số lượng bạn yêu cầu.',
  );
  assert.equal(
    localizeApiError(
      apiError('ORDER_NOT_FOUND', 'Order not found with ID: 123', 404),
    ),
    'Không tìm thấy đơn hàng.',
  );
  assert.equal(
    localizeApiError(apiError('CART_EMPTY', 'The cart is empty', 400)),
    'Giỏ hàng của bạn hiện đang trống. Hãy chọn sản phẩm trước khi tiến hành đặt hàng.',
  );
});

test('BUG-10: matches plain Error English strings and keeps already-Vietnamese messages', () => {
  assert.equal(
    localizeApiError(new Error('Product not found with slug: khong-co')),
    'Không tìm thấy sản phẩm hoặc sản phẩm hiện không còn kinh doanh.',
  );
  assert.equal(
    localizeApiError(new Error('Order not found with ID: abc')),
    'Không tìm thấy đơn hàng.',
  );
  assert.equal(
    localizeApiError(
      apiError('COUPON_EXPIRED', 'Mã giảm giá đã hết hạn sử dụng.', 400),
    ),
    'Mã giảm giá đã hết hạn sử dụng.',
  );
  assert.equal(
    localizeApiError(null, 'Không tải được dữ liệu.'),
    'Không tải được dữ liệu.',
  );
});

test('explains the 99-unit cart line limit and keeps other add-to-cart errors', () => {
  assert.equal(
    addToCartErrorMessage(
      apiError('VALIDATION_ERROR', 'Quantity per cart item cannot exceed 99'),
    ),
    'Mỗi sản phẩm chỉ được tối đa 99 chiếc trong giỏ. Hãy kiểm tra số lượng đang có trong giỏ hàng.',
  );
  assert.equal(
    addToCartErrorMessage(apiError('INSUFFICIENT_STOCK', 'Not enough', 409)),
    'Số lượng tồn kho không đủ cho số lượng bạn yêu cầu.',
  );
});

test('localizes the refund rule for unpaid orders', () => {
  assert.equal(
    localizeApiError(
      apiError(
        'ORDER_NOT_PAID',
        'Order must be paid before requesting a refund',
      ),
    ),
    'Đơn hàng cần được thanh toán trước khi yêu cầu hoàn tiền.',
  );
});
