const key = 'guest_cart_token';

export const guestCartTokenStorage = {
  get: () => window.localStorage.getItem(key),
  set(token: string) {
    window.localStorage.setItem(key, token);
  },
  clear(token: string) {
    if (this.get() === token) window.localStorage.removeItem(key);
  },
};
