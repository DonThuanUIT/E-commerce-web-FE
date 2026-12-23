import { withRefreshLock } from '../../../config/interceptors/customerSessionInterceptor.ts';
import { cartService } from '../../cart/services/cartService.ts';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage.ts';
import { customerTokenStorage } from '../utils/customerTokenStorage.ts';
import { takeOAuthStart } from '../utils/oauthStart.ts';
import { authService } from './authService.ts';

/** How a return from Google or Facebook ended. */
export type OAuthOutcome =
  | {
      status: 'signedIn';
      customerId: string;
      /** Guest cart now part of the customer's cart, or null when none was merged. */
      mergedGuestToken: string | null;
      redirect: string;
    }
  | {
      status: 'failed';
      /** Result code sent by the backend; `success` when the session could not be opened. */
      code: string | null;
      /** The customer was adding the provider and keeps the session they had. */
      linking: boolean;
      redirect: string;
    };

/**
 * Finishes a Google or Facebook sign-in after the backend returned to the storefront.
 *
 * On success the backend has only set the HttpOnly refresh cookie. This exchanges it
 * for an access token, stores the session and merges the guest cart. A failed merge
 * keeps the guest cart and does not undo the sign-in.
 *
 * @param {string | null} code - `result` query parameter of the callback URL.
 * @returns {Promise<OAuthOutcome>} Never rejects; failures are part of the outcome.
 */
export async function completeOAuthSignIn(
  code: string | null,
): Promise<OAuthOutcome> {
  const start = takeOAuthStart();
  const redirect = start?.redirect ?? '/';
  const failed = {
    status: 'failed',
    code,
    linking: start?.linking ?? false,
    redirect,
  } as const;
  if (code !== 'success' || !start) return failed;

  let customerId = '';
  try {
    // Another tab must not spend the same single-use refresh cookie meanwhile.
    await withRefreshLock(async () => {
      const session = await authService.refreshSession();
      customerTokenStorage.setSession(session.accessToken, session.customer);
      customerId = session.customer.id;
    });
  } catch {
    return failed;
  }

  const guestToken = guestCartTokenStorage.getToken();
  let mergedGuestToken: string | null = null;
  if (guestToken) {
    try {
      await cartService.mergeGuestCart(guestToken);
      mergedGuestToken = guestToken;
    } catch {
      // The token stays stored, so the next password sign-in can still merge the cart.
    }
  }
  return { status: 'signedIn', customerId, mergedGuestToken, redirect };
}
