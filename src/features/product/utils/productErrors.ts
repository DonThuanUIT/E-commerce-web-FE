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
 * Picks the code used for feedback, letting auth statuses win over business codes.
 * @param {ApiRequestError} error - Normalized request failure.
 * @returns {string} Error code to look up in the message tables.
 */
function getFailureCode(error: ApiRequestError): string {
  if (error.status === 401) return 'UNAUTHORIZED';
  return error.status === 403 ? 'FORBIDDEN' : error.code;
}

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
    'The selected size chart no longer exists. Choose another one.',
  PRODUCT_NOT_FOUND: 'This product no longer exists.',
  UNAUTHORIZED: 'Sign in with a staff account to change size charts.',
  FORBIDDEN: 'Your staff account does not have permission to change products.',
};

/**
 * Explains a failed size chart update in English without server diagnostics.
 * @param {unknown} error - Rejected size chart request.
 * @returns {string} Message shown in the size chart dialog.
 */
export function getSizeChartUpdateMessage(error: unknown): string {
  const code = error instanceof ApiRequestError ? getFailureCode(error) : '';
  return Object.hasOwn(sizeChartErrorMessages, code)
    ? sizeChartErrorMessages[code]
    : 'Unable to update the size chart. Please try again.';
}

/** Copy that differs when staff upload images from their device. */
const imageUploadErrorMessages: Readonly<Record<string, string>> = {
  ...productErrorMessages,
  IMAGE_UPLOAD_NOT_CONFIGURED:
    'Image upload is not set up on this server. Add an image URL instead.',
  IMAGE_REJECTED: 'The image host rejected this file. Try another image.',
  UNAUTHORIZED: 'Sign in with a staff account to upload images.',
  FORBIDDEN: 'Your staff account does not have permission to upload images.',
};

/**
 * Explains a failed image upload in English without server diagnostics.
 * @param {unknown} error - Rejected ticket request or Cloudinary transfer.
 * @returns {string} Message shown next to the upload button.
 */
export function getImageUploadMessage(error: unknown): string {
  const code = error instanceof ApiRequestError ? getFailureCode(error) : '';
  return Object.hasOwn(imageUploadErrorMessages, code)
    ? imageUploadErrorMessages[code]
    : 'Unable to upload the image. Please try again.';
}
