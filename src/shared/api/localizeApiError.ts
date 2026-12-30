import { msg } from '../i18n/language.ts';
import { ApiRequestError } from './apiRequestError.ts';

const ERROR_MESSAGE_BY_CODE: Readonly<Record<string, () => string>> = {
  // Catalog / Product / Category
  INVALID_PRICE_RANGE: () =>
    msg('Minimum price must not be greater than maximum price.'),
  PRODUCT_NOT_FOUND: () => msg('Product not found or currently unavailable.'),
  CATEGORY_NOT_FOUND: () => msg('Category not found or currently unavailable.'),
  INVENTORY_NOT_FOUND: () =>
    msg('Inventory record not found for this variant.'),
  SIZE_CHART_NOT_FOUND: () => msg('Size chart not found.'),
  SIZE_CHART_IN_USE: () =>
    msg('This size chart is currently assigned to one or more products.'),
  INVALID_SIZE_CHART_RANGE: () =>
    msg('Minimum measurement must not exceed maximum measurement.'),
  DUPLICATE_SIZE_CODE: () => msg('Duplicate size code in size chart.'),
  PRODUCT_SLUG_CONFLICT: () => msg('This product slug is already in use.'),
  PRODUCT_SKU_CONFLICT: () =>
    msg('This SKU already exists or is duplicated in the request.'),
  INVALID_ATTRIBUTE_VALUE: () =>
    msg('Invalid or duplicated product attribute value.'),
  PRODUCT_ALREADY_ACTIVE: () => msg('This product is already active.'),
  PRODUCT_INVALID_STATUS_TRANSITION: () =>
    msg('Only draft products can be published.'),
  PRODUCT_NO_ACTIVE_VARIANT: () =>
    msg('Product must have at least one active variant to publish.'),
  IMAGE_UPLOAD_NOT_CONFIGURED: () =>
    msg('Image upload service is not configured.'),
  CATEGORY_SLUG_ALREADY_EXISTS: () =>
    msg('This category slug is already in use.'),
  PARENT_CATEGORY_NOT_FOUND: () => msg('Parent category not found.'),
  CIRCULAR_CATEGORY_REFERENCE: () =>
    msg('A category cannot be its own parent or ancestor.'),
  CANNOT_DELETE_CATEGORY_WITH_CHILDREN: () =>
    msg('Cannot delete a category that still has subcategories.'),
  CANNOT_DELETE_CATEGORY_WITH_PRODUCTS: () =>
    msg('Cannot delete a category that still has active products.'),

  // Auth / Customer / Account / Address / Measurements
  INVALID_CREDENTIALS: () => msg('Incorrect email or password.'),
  ACCOUNT_NOT_ACTIVE: () => msg('This account is not active.'),
  EMAIL_NOT_VERIFIED: () =>
    msg('Please verify your email address before signing in.'),
  EMAIL_VERIFICATION_REQUIRED: () =>
    msg('Please verify your email address before signing in.'),
  TOO_MANY_LOGIN_ATTEMPTS: () =>
    msg('Too many failed login attempts. Please try again later.'),
  RATE_LIMIT_EXCEEDED: () =>
    msg('Too many failed login attempts. Please try again later.'),
  CUSTOMER_NOT_FOUND: () => msg('Customer account not found.'),
  USER_NOT_FOUND: () => msg('Customer account not found.'),
  EMAIL_ALREADY_REGISTERED: () => msg('This email address is already in use.'),
  INVALID_VERIFICATION_TOKEN: () =>
    msg('Verification link is invalid or does not exist.'),
  EXPIRED_VERIFICATION_TOKEN: () => msg('Verification link has expired.'),
  TOKEN_ALREADY_USED: () => msg('This link has already been used.'),
  EMAIL_ALREADY_VERIFIED: () => msg('This email address is already verified.'),
  CURRENT_PASSWORD_INVALID: () => msg('Current password is incorrect.'),
  PASSWORD_UNCHANGED: () =>
    msg('New password must be different from your current password.'),
  PASSWORD_NOT_CONFIGURED: () =>
    msg('This account uses linked sign-in and has no password configured yet.'),
  INVALID_RESET_TOKEN: () =>
    msg('Reset link is invalid, expired, or has already been used.'),
  OAUTH_EMAIL_REQUIRED: () =>
    msg('The sign-in provider did not supply an email address.'),
  OAUTH_ACCOUNT_LINK_REQUIRED: () =>
    msg('Sign in with your existing account before linking this provider.'),
  OAUTH_IDENTITY_CONFLICT: () =>
    msg('This provider account is already linked to another customer.'),
  OAUTH_LAST_SIGN_IN_METHOD: () =>
    msg('Keep at least one linked provider when no password is set.'),
  ADDRESS_NOT_FOUND: () => msg('Delivery address not found.'),
  CANNOT_DELETE_ONLY_DEFAULT_ADDRESS: () =>
    msg('Cannot delete the only default address. Add another address first.'),
  MEASUREMENT_NOT_FOUND: () => msg('Body measurements not found.'),
  INVALID_MEASUREMENT_VALUES: () =>
    msg('Body measurements contain invalid values.'),

  // Cart / Order / Shipping / Returns
  VARIANT_NOT_PURCHASABLE: () =>
    msg('This product variant is no longer available for sale.'),
  INSUFFICIENT_STOCK: () =>
    msg('Not enough stock available for the requested quantity.'),
  CART_ITEM_NOT_FOUND: () => msg('Cart item not found.'),
  CART_EMPTY: () => msg('Your cart is empty.'),
  ORDER_NOT_FOUND: () => msg('Order not found.'),
  ORDER_CANNOT_BE_CANCELLED: () =>
    msg('Only pending or confirmed orders can be cancelled.'),
  ORDER_ALREADY_CANCELLED: () => msg('This order has already been cancelled.'),
  REFUND_NOT_PENDING: () => msg('No refund is waiting to be processed.'),
  GUEST_EMAIL_REQUIRED: () =>
    msg('Please provide an email address to place a guest order.'),
  PAID_AFTER_ORDER_CLOSED: () =>
    msg(
      'Payment was received after the order closed. Please handle or refund manually.',
    ),
  ORDER_NOT_DELIVERED: () =>
    msg('Only delivered orders are eligible for a return request.'),
  ORDER_NOT_PAID: () =>
    msg('This order must be paid before you can request a refund.'),
  RETURN_WINDOW_EXPIRED: () =>
    msg('The return window for this order has expired.'),
  RETURN_ITEM_NOT_FOUND_IN_ORDER: () =>
    msg('The selected item does not belong to this order.'),
  RETURN_QUANTITY_EXCEEDED: () =>
    msg('Requested return quantity exceeds the remaining eligible quantity.'),
  RETURN_REQUEST_NOT_FOUND: () => msg('Return request not found.'),
  BANK_INFO_REQUIRED: () =>
    msg('Please enter complete bank account details for the refund.'),
  PROOF_IMAGES_REQUIRED: () => msg('Please attach at least one proof photo.'),
  INVALID_RETURN_TYPE: () => msg('Invalid return request type.'),
  EXCHANGE_VARIANT_REQUIRED: () =>
    msg('Please select a replacement variant for each exchanged item.'),
  EXCHANGE_VARIANT_NOT_FOUND: () =>
    msg('The selected replacement variant is no longer available.'),
  EXCHANGE_VARIANT_MISMATCH_PRODUCT: () =>
    msg('Replacement variant must belong to the same product.'),
  EXCHANGE_VARIANT_SAME_AS_ORIGINAL: () =>
    msg('Replacement variant must be different from the original item.'),
  EXCHANGE_VARIANT_OUT_OF_STOCK: () =>
    msg('The selected replacement variant is out of stock.'),
  CARRIER_NOT_FOUND: () => msg('Shipping carrier not found.'),
  SHIPMENT_NOT_FOUND: () => msg('Shipment not found.'),
  DUPLICATE_TRACKING_CODE: () =>
    msg('This tracking code already exists for the selected carrier.'),
  INVALID_ORDER_STATUS_FOR_SHIPMENT: () =>
    msg('Order must be in packing status before creating a shipment.'),
  SHIPMENT_ALREADY_EXISTS_FOR_ORDER: () =>
    msg('A shipment already exists for this order.'),
  INVALID_SHIPMENT_STATUS: () => msg('Invalid shipment status.'),
  SHIPMENT_ALREADY_TERMINAL: () =>
    msg('Cannot update a shipment that is already in a final status.'),

  // Staff / Common
  STAFF_NOT_FOUND: () => msg('Staff account not found.'),
  ROLE_NOT_FOUND: () => msg('Staff role not found.'),
  STAFF_EMAIL_ALREADY_EXISTS: () =>
    msg('This staff email address is already registered.'),
  CANNOT_LOCK_OWN_ACCOUNT: () => msg('Cannot lock your own account.'),
  CANNOT_LOCK_LAST_ACTIVE_ADMIN: () =>
    msg('Cannot lock the last active administrator account.'),
  CANNOT_DEMOTE_LAST_ACTIVE_ADMIN: () =>
    msg('Cannot change the role of the last active administrator.'),
  INVALID_SETUP_TOKEN: () => msg('Setup link is invalid or does not exist.'),
  EXPIRED_SETUP_TOKEN: () => msg('Setup link has expired.'),
  STAFF_ACCOUNT_LOCKED: () => msg('This staff account is locked.'),
  INVALID_REFRESH_TOKEN: () => msg('Your session has expired. Sign in again.'),
  AUDIT_LOG_NOT_FOUND: () => msg('Audit log record not found.'),
  UNAUTHORIZED: () => msg('Please sign in to continue.'),
  FORBIDDEN: () => msg('You do not have permission to perform this action.'),
  NOT_FOUND: () => msg('Requested resource was not found.'),
  CONFLICT: () => msg('Request conflicts with the current state.'),
  VALIDATION_ERROR: () => msg('Please check your entered information.'),
  INTERNAL_ERROR: () =>
    msg('An unexpected server error occurred. Please try again.'),
};

const MESSAGE_FALLBACK_PATTERNS: ReadonlyArray<
  readonly [RegExp, () => string]
> = [
  [
    /minimum price must not be greater/i,
    () => msg('Minimum price must not be greater than maximum price.'),
  ],
  [
    /product not found/i,
    () => msg('Product not found or currently unavailable.'),
  ],
  [
    /category not found/i,
    () => msg('Category not found or currently unavailable.'),
  ],
  [/invalid email or password/i, () => msg('Incorrect email or password.')],
  [
    /not enough stock/i,
    () => msg('Not enough stock available for the requested quantity.'),
  ],
  [/order not found/i, () => msg('Order not found.')],
  [/the cart is empty/i, () => msg('Your cart is empty.')],
  [
    /fromDate cannot be after toDate/i,
    () => msg('Start date cannot be after end date.'),
  ],
  [
    /return window.*expired/i,
    () => msg('The return window for this order has expired.'),
  ],
  [/return request not found/i, () => msg('Return request not found.')],
];

/**
 * Translates backend API errors into localized UI copy without mutating raw
 * `ApiRequestError.message` values expected by service/client contracts.
 */
export function localizeApiError(error: unknown, fallback?: string): string {
  const defaultMessage =
    fallback ?? msg('An error occurred. Please try again.');

  if (error instanceof ApiRequestError) {
    const codeMapper = ERROR_MESSAGE_BY_CODE[error.code];
    if (codeMapper) {
      return codeMapper();
    }
    for (const [pattern, mapper] of MESSAGE_FALLBACK_PATTERNS) {
      if (pattern.test(error.message)) {
        return mapper();
      }
    }
    return error.message || defaultMessage;
  }

  if (error instanceof Error) {
    for (const [pattern, mapper] of MESSAGE_FALLBACK_PATTERNS) {
      if (pattern.test(error.message)) {
        return mapper();
      }
    }
    return error.message || defaultMessage;
  }

  return defaultMessage;
}
