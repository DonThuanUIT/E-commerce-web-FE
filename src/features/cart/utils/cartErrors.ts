import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import { localizeApiError } from '../../../shared/api/localizeApiError.ts';
import { msg } from '../../../shared/i18n/language.ts';

/** Most units of one variant the server keeps on a cart line. */
export const MAX_CART_LINE_QUANTITY = 99;

/**
 * Explains why an item could not be added to the cart.
 *
 * The product page only sends 1 to 99 units, so a validation error means the
 * units already in the cart push the line over the limit.
 */
export function addToCartErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.code === 'VALIDATION_ERROR') {
    return msg(
      'You can have up to {0} of this item in your cart. Check the quantity already there.',
      MAX_CART_LINE_QUANTITY,
    );
  }
  return localizeApiError(error, msg('Could not add to cart. Try again.'));
}
