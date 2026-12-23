import { safeRedirectPath } from './redirectPath.ts';

const OAUTH_START_KEY = 'customer_oauth_start';
/** Longest time a customer may spend on the provider's pages. */
const MAX_AGE_MS = 15 * 60 * 1000;

/** Sign-in started in this tab and not finished yet. */
interface OAuthStart {
  redirect: string;
  linking: boolean;
}

/**
 * Remembers in this tab that a Google or Facebook sign-in was started here.
 *
 * @param {string | null} redirect - Page to open once signed in.
 * @param {boolean} linking - Whether a signed-in customer is adding the provider.
 * @param {number} now - Current time in milliseconds.
 * @returns {void} Stores the start; does nothing when storage is unavailable.
 */
export function rememberOAuthStart(
  redirect: string | null,
  linking = false,
  now = Date.now(),
): void {
  try {
    window.sessionStorage.setItem(
      OAUTH_START_KEY,
      JSON.stringify({
        startedAt: now,
        redirect: safeRedirectPath(redirect),
        linking,
      }),
    );
  } catch {
    // Without storage the callback asks the customer to sign in again.
  }
}

/**
 * Reads and removes the remembered start, so a callback URL works only once and
 * only in the tab that started it. Opening a prepared callback link signs nobody in.
 *
 * @param {number} now - Current time in milliseconds.
 * @returns {OAuthStart | null} What was started, or null when no recent
 * sign-in was started in this tab.
 */
export function takeOAuthStart(now = Date.now()): OAuthStart | null {
  try {
    const raw = window.sessionStorage.getItem(OAUTH_START_KEY);
    window.sessionStorage.removeItem(OAUTH_START_KEY);
    const start = JSON.parse(raw ?? 'null') as {
      startedAt?: unknown;
      redirect?: unknown;
      linking?: unknown;
    } | null;
    if (typeof start?.startedAt !== 'number') return null;
    const age = now - start.startedAt;
    if (age < 0 || age > MAX_AGE_MS) return null;
    return {
      redirect: safeRedirectPath(
        typeof start.redirect === 'string' ? start.redirect : null,
      ),
      linking: start.linking === true,
    };
  } catch {
    return null;
  }
}
