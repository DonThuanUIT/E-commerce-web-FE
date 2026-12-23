import { safeRedirectPath } from './redirectPath.ts';

const OAUTH_START_KEY = 'customer_oauth_start';
/** Longest time a customer may spend on the provider's pages. */
const MAX_AGE_MS = 15 * 60 * 1000;

/**
 * Remembers in this tab that a Google or Facebook sign-in was started here.
 *
 * @param {string | null} redirect - Page to open once signed in.
 * @param {number} now - Current time in milliseconds.
 * @returns {void} Stores the start; does nothing when storage is unavailable.
 */
export function rememberOAuthStart(
  redirect: string | null,
  now = Date.now(),
): void {
  try {
    window.sessionStorage.setItem(
      OAUTH_START_KEY,
      JSON.stringify({ startedAt: now, redirect: safeRedirectPath(redirect) }),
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
 * @returns {{ redirect: string } | null} Page to open, or null when no recent
 * sign-in was started in this tab.
 */
export function takeOAuthStart(now = Date.now()): { redirect: string } | null {
  try {
    const raw = window.sessionStorage.getItem(OAUTH_START_KEY);
    window.sessionStorage.removeItem(OAUTH_START_KEY);
    const start = JSON.parse(raw ?? 'null') as {
      startedAt?: unknown;
      redirect?: unknown;
    } | null;
    if (typeof start?.startedAt !== 'number') return null;
    const age = now - start.startedAt;
    if (age < 0 || age > MAX_AGE_MS) return null;
    return {
      redirect: safeRedirectPath(
        typeof start.redirect === 'string' ? start.redirect : null,
      ),
    };
  } catch {
    return null;
  }
}
