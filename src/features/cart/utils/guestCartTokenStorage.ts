const GUEST_CART_TOKEN_KEY = 'guest_cart_token';

function hasStorage(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

/**
 * Browser storage helper for anonymous guest cart identification (`X-Guest-Cart-Token`).
 */
export const guestCartTokenStorage = {
  getToken(): string | null {
    if (!hasStorage()) return null;
    const token = window.localStorage.getItem(GUEST_CART_TOKEN_KEY);
    return token && token.trim() ? token : null;
  },

  setToken(token: string): void {
    if (!hasStorage() || !token || !token.trim()) return;
    window.localStorage.setItem(GUEST_CART_TOKEN_KEY, token.trim());
  },

  clear(): void {
    if (!hasStorage()) return;
    window.localStorage.removeItem(GUEST_CART_TOKEN_KEY);
  },
};
