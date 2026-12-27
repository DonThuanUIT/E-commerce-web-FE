import type { QueryClient } from '@tanstack/react-query';
import {
  cartQueryOptions,
  GUEST_CART_QUERY_KEY,
} from '../../cart/hooks/useCart.ts';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage.ts';

/**
 * Switches the cart shown in the storefront from the guest's to the customer's, and
 * drops what a previous customer of this tab left in the cache.
 *
 * Call after the session is stored.
 *
 * @param {QueryClient} queryClient - Cache shared by every customer of this tab.
 * @param {string} customerId - Customer who just signed in.
 * @param {string | null} mergedGuestToken - Guest cart merged by the backend; its token
 * is removed unless another tab has replaced it.
 * @returns {Promise<void>} Resolves once stale carts are dropped; the customer's cart
 * keeps loading in the background.
 */
export async function adoptCustomerCart(
  queryClient: QueryClient,
  customerId: string,
  mergedGuestToken: string | null,
): Promise<void> {
  if (
    mergedGuestToken &&
    guestCartTokenStorage.getToken() === mergedGuestToken
  ) {
    guestCartTokenStorage.clear();
  }
  // An expired session reaches sign-in without a page load, and addresses, orders and
  // wishlists are cached without a customer id. Queries on screen here are public.
  queryClient.removeQueries({ type: 'inactive' });
  queryClient.removeQueries({ queryKey: GUEST_CART_QUERY_KEY, exact: true });
  const customerCart = cartQueryOptions(customerId);
  await queryClient.invalidateQueries({
    queryKey: customerCart.queryKey,
    refetchType: 'none',
  });
  void queryClient.prefetchQuery(customerCart);
}
