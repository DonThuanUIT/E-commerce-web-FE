import {
  CUSTOMER_ACCESS_TOKEN_KEY,
  CUSTOMER_PROFILE_KEY,
  CUSTOMER_SESSION_EXPIRED_EVENT,
} from '../../../config/interceptors/customerSessionInterceptor.ts';

export interface StoredCustomerProfile {
  id: string;
  email: string;
  fullName: string;
  status: string;
  createdAt: string;
}

function hasStorage(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

export const customerTokenStorage = {
  getAccessToken(): string | null {
    if (!hasStorage()) return null;
    return window.localStorage.getItem(CUSTOMER_ACCESS_TOKEN_KEY);
  },

  setSession(accessToken: string, customer?: StoredCustomerProfile): void {
    if (!hasStorage()) return;
    window.localStorage.setItem(CUSTOMER_ACCESS_TOKEN_KEY, accessToken);
    if (customer) {
      window.localStorage.setItem(
        CUSTOMER_PROFILE_KEY,
        JSON.stringify(customer),
      );
    }
  },

  getCustomerProfile(): StoredCustomerProfile | null {
    if (!hasStorage()) return null;
    const raw = window.localStorage.getItem(CUSTOMER_PROFILE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredCustomerProfile;
    } catch {
      return null;
    }
  },

  clear(): void {
    if (!hasStorage()) return;
    window.localStorage.removeItem(CUSTOMER_ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(CUSTOMER_PROFILE_KEY);
  },

  /**
   * Listens for a request discovering that the session can no longer be renewed.
   * Explicit logouts and password changes do not notify; they navigate themselves.
   *
   * @param {() => void} listener - Called after the stored session is removed.
   * @returns {() => void} Stops listening.
   */
  subscribeToExpiry(listener: () => void): () => void {
    window.addEventListener(CUSTOMER_SESSION_EXPIRED_EVENT, listener);
    return () =>
      window.removeEventListener(CUSTOMER_SESSION_EXPIRED_EVENT, listener);
  },
};
