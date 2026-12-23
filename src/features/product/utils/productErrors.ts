import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { ProductFormFailure } from '../types/productForm';

/** Vietnamese feedback shared by product creation, publishing and section errors. */
const productErrorMessages: Readonly<Record<string, string>> = {
  PRODUCT_SLUG_CONFLICT: 'Slug này đã được dùng. Vui lòng chọn slug khác.',
  PRODUCT_SKU_CONFLICT:
    'Có SKU bị trùng. Vui lòng kiểm tra các biến thể rồi thử lại.',
  CATEGORY_NOT_FOUND:
    'Danh mục đã chọn không còn nữa. Vui lòng chọn danh mục khác.',
  SIZE_CHART_NOT_FOUND: 'Bảng size đã chọn không còn nữa.',
  INVALID_ATTRIBUTE_VALUE:
    'Size hoặc màu đã chọn không hợp lệ. Vui lòng kiểm tra các biến thể rồi thử lại.',
  PRODUCT_NOT_FOUND: 'Không tìm thấy sản phẩm nên không thể đăng bán.',
  PRODUCT_ALREADY_ACTIVE: 'Sản phẩm này đang được bán.',
  PRODUCT_INVALID_STATUS_TRANSITION:
    'Không thể đăng bán sản phẩm ở trạng thái hiện tại.',
  PRODUCT_NO_ACTIVE_VARIANT:
    'Sản phẩm cần ít nhất một biến thể đang bán để đăng bán.',
  VALIDATION_ERROR: 'Vui lòng kiểm tra các ô được đánh dấu.',
  UNAUTHORIZED:
    'Vui lòng đăng nhập bằng tài khoản nhân viên để tạo hoặc đăng bán sản phẩm.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền tạo hoặc đăng bán sản phẩm.',
  NETWORK_ERROR: 'Không kết nối được máy chủ. Vui lòng thử lại.',
  ERR_NETWORK: 'Không kết nối được máy chủ. Vui lòng thử lại.',
  ECONNABORTED: 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.',
  ETIMEDOUT: 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.',
};

/**
 * Picks the code used for feedback, letting auth statuses win over business codes.
 * @param {ApiRequestError} error - Normalized request failure.
 * @returns {string} Error code to look up in the message tables.
 */
function getFailureCode(error: ApiRequestError): string {
  if (error.status === 401) return 'UNAUTHORIZED';
  return error.status === 403 ? 'FORBIDDEN' : error.code;
}

/**
 * Maps product write errors to Vietnamese copy while retaining exact field paths.
 * SKU/attribute errors without a server-provided index belong to the variants
 * section. Unknown messages use an operation-specific fallback without diagnostics.
 * @param {unknown} error - Rejected create or publish request.
 * @param {'create' | 'publish'} [operation='create'] - Write that failed.
 * @returns {ProductFormFailure} Banner and inline feedback; no saved data is changed.
 */
export function getProductFormFailure(
  error: unknown,
  operation: 'create' | 'publish' = 'create',
): ProductFormFailure {
  const fallback = `Không thể ${operation === 'create' ? 'tạo' : 'đăng bán'} sản phẩm. Vui lòng thử lại.`;
  if (!(error instanceof ApiRequestError))
    return { message: fallback, fieldErrors: {} };

  const fieldErrors = Object.fromEntries(
    error.fieldErrors.map(({ field, message }) => [field, message]),
  );
  const code = getFailureCode(error);
  const message = Object.hasOwn(productErrorMessages, code)
    ? productErrorMessages[code]
    : fallback;

  if (code === 'PRODUCT_SLUG_CONFLICT' && !fieldErrors.slug)
    fieldErrors.slug = message;
  if (code === 'CATEGORY_NOT_FOUND' && !fieldErrors.categoryId)
    fieldErrors.categoryId = message;
  if (code === 'SIZE_CHART_NOT_FOUND' && !fieldErrors.sizeChartId)
    fieldErrors.sizeChartId = message;
  if (
    ['PRODUCT_SKU_CONFLICT', 'INVALID_ATTRIBUTE_VALUE'].includes(code) &&
    !error.fieldErrors.some(({ field }) =>
      /^variants\[\d+\](?:\.|$)/.test(field),
    )
  )
    fieldErrors.variants ??= message;

  return { message, fieldErrors };
}

/** Copy that differs when staff change the size chart of an existing product. */
const sizeChartErrorMessages: Readonly<Record<string, string>> = {
  ...productErrorMessages,
  SIZE_CHART_NOT_FOUND:
    'Bảng size đã chọn không còn nữa. Vui lòng chọn bảng khác.',
  PRODUCT_NOT_FOUND: 'Sản phẩm này không còn nữa.',
  UNAUTHORIZED: 'Vui lòng đăng nhập bằng tài khoản nhân viên để đổi bảng size.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền sửa sản phẩm.',
};

/**
 * Explains a failed size chart update in Vietnamese without server diagnostics.
 * @param {unknown} error - Rejected size chart request.
 * @returns {string} Message shown in the size chart dialog.
 */
export function getSizeChartUpdateMessage(error: unknown): string {
  const code = error instanceof ApiRequestError ? getFailureCode(error) : '';
  return Object.hasOwn(sizeChartErrorMessages, code)
    ? sizeChartErrorMessages[code]
    : 'Không thể đổi bảng size. Vui lòng thử lại.';
}

/** Copy that differs when staff upload images from their device. */
const imageUploadErrorMessages: Readonly<Record<string, string>> = {
  ...productErrorMessages,
  IMAGE_UPLOAD_NOT_CONFIGURED:
    'Máy chủ chưa bật tải ảnh lên. Vui lòng thêm ảnh bằng URL.',
  IMAGE_REJECTED: 'Máy chủ ảnh từ chối tệp này. Vui lòng thử ảnh khác.',
  UNAUTHORIZED: 'Vui lòng đăng nhập bằng tài khoản nhân viên để tải ảnh lên.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền tải ảnh lên.',
};

/**
 * Explains a failed image upload in Vietnamese without server diagnostics.
 * @param {unknown} error - Rejected ticket request or Cloudinary transfer.
 * @returns {string} Message shown next to the upload button.
 */
export function getImageUploadMessage(error: unknown): string {
  const code = error instanceof ApiRequestError ? getFailureCode(error) : '';
  return Object.hasOwn(imageUploadErrorMessages, code)
    ? imageUploadErrorMessages[code]
    : 'Không thể tải ảnh lên. Vui lòng thử lại.';
}
