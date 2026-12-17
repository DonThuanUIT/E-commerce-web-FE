import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { ProductFormFailure } from '../types/productForm';

/** English feedback shared by product creation, publishing and section errors. */
const productErrorMessages: Readonly<Record<string, string>> = {
  PRODUCT_SLUG_CONFLICT: 'This slug is already in use. Choose another slug.',
  PRODUCT_SKU_CONFLICT:
    'A SKU conflicts with an existing SKU. Review the variants and try again.',
  CATEGORY_NOT_FOUND:
    'The selected category is no longer available. Choose another category.',
  SIZE_CHART_NOT_FOUND: 'The selected size chart is no longer available.',
  INVALID_ATTRIBUTE_VALUE:
    'The selected size or color references are invalid. Review the variants and try again.',
  PRODUCT_NOT_FOUND: 'This product could not be found. It cannot be published.',
  PRODUCT_ALREADY_ACTIVE: 'This product is already active.',
  PRODUCT_INVALID_STATUS_TRANSITION:
    'This product cannot be published from its current status.',
  PRODUCT_NO_ACTIVE_VARIANT:
    'This product needs at least one active variant before it can be published.',
  VALIDATION_ERROR: 'Please review the highlighted fields.',
  UNAUTHORIZED: 'Sign in with a staff account to create or publish products.',
  FORBIDDEN:
    'Your staff account does not have permission to create or publish products.',
  NETWORK_ERROR: 'Unable to connect to the server. Please try again.',
  ERR_NETWORK: 'Unable to connect to the server. Please try again.',
  ECONNABORTED: 'The request timed out. Please try again.',
  ETIMEDOUT: 'The request timed out. Please try again.',
};

/**
 * Maps product write errors to English copy while retaining exact field paths.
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
  const fallback = `Unable to ${operation} the product. Please try again.`;
  if (!(error instanceof ApiRequestError))
    return { message: fallback, fieldErrors: {} };

  const fieldErrors = Object.fromEntries(
    error.fieldErrors.map(({ field, message }) => [field, message]),
  );
  const code =
    error.status === 401
      ? 'UNAUTHORIZED'
      : error.status === 403
        ? 'FORBIDDEN'
        : error.code;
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
