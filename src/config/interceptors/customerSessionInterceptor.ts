import {
  isAxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ApiRequestError } from '../../shared/api/apiRequestError.ts';

/** localStorage key holding the customer's short-lived access token. */
export const CUSTOMER_ACCESS_TOKEN_KEY = 'customer_access_token';
/** localStorage key holding the signed-in customer's profile as JSON. */
export const CUSTOMER_PROFILE_KEY = 'customer_profile';
/** Window event fired when a request finds that the customer session has ended. */
export const CUSTOMER_SESSION_EXPIRED_EVENT = 'customer-session-expired';
/** Exchanges the HttpOnly refresh cookie; must be sent without a Bearer token. */
export const CUSTOMER_REFRESH_PATH = '/v1/auth/refresh';

/** Request configuration marked once it has been sent again after a 401. */
interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  /** Prevents a second refresh when the repeated request also answers 401. */
  sessionRetried?: boolean;
}

/** Fields read from a successful customer refresh response. */
interface RefreshEnvelope {
  data: { accessToken: string; customer: unknown };
}

/**
 * Runs a refresh exclusively across browser tabs when Web Locks are available.
 *
 * Tabs share one single-use refresh cookie, and the backend revokes the session
 * when a used cookie is sent again.
 *
 * @param {() => Promise<void>} task - Refresh work to run while holding the lock.
 * @returns {Promise<void>} Settles with the task's own result.
 */
export async function withRefreshLock(
  task: () => Promise<void>,
): Promise<void> {
  // Browsers only expose Web Locks on HTTPS and localhost.
  if (typeof navigator === 'undefined' || !navigator.locks) return task();
  await navigator.locks.request('customer-session-refresh', task);
}

/**
 * Replaces a rejected access token, or removes the session when it cannot be renewed.
 *
 * Does nothing when the stored token already changed, for example after a refresh
 * in another tab, a new login or a logout.
 *
 * @param {AxiosInstance} instance - Client used to call the refresh endpoint.
 * @param {string} rejectedToken - Access token the backend answered 401 to.
 * @returns {Promise<void>} Resolves once storage holds a new token or no session.
 * @throws {ApiRequestError} When the refresh fails without the backend refusing the
 * session, such as a network failure; the stored session is then kept.
 */
async function renewSession(
  instance: AxiosInstance,
  rejectedToken: string,
): Promise<void> {
  const storage = window.localStorage;
  const isCurrent = () =>
    storage.getItem(CUSTOMER_ACCESS_TOKEN_KEY) === rejectedToken;
  if (!isCurrent()) return;

  try {
    const response = await instance.post<RefreshEnvelope>(
      CUSTOMER_REFRESH_PATH,
      null,
      { withCredentials: true },
    );
    // A logout or new login during the refresh takes precedence.
    if (!isCurrent()) return;
    const { accessToken, customer } = response.data.data;
    storage.setItem(CUSTOMER_ACCESS_TOKEN_KEY, accessToken);
    storage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(customer));
  } catch (error) {
    const refused =
      error instanceof ApiRequestError &&
      (error.status === 401 || error.status === 403);
    if (!refused) throw error;
    if (!isCurrent()) return;
    storage.removeItem(CUSTOMER_ACCESS_TOKEN_KEY);
    storage.removeItem(CUSTOMER_PROFILE_KEY);
  }
}

/**
 * Recovers customer requests rejected because their access token is expired or invalid.
 *
 * The backend answers 401 to any request carrying a dead token, even on public
 * endpoints. On such a 401 the session is refreshed once for all concurrent
 * requests, then each request is sent again a single time with the new token.
 * When the session cannot be renewed it is removed,
 * {@link CUSTOMER_SESSION_EXPIRED_EVENT} is fired, and only GET requests are sent
 * again as a guest: writes keep their 401 so they never run under another identity.
 *
 * Requests sent without a token are left alone. Register before the interceptor
 * that normalizes errors, which must still see the original Axios error.
 *
 * @param {AxiosInstance} instance - Customer client whose request interceptor
 * attaches the stored token, except to {@link CUSTOMER_REFRESH_PATH}.
 * @returns {void} Registers the response handler for subsequent requests.
 */
export function setupCustomerSessionInterceptor(instance: AxiosInstance): void {
  let pendingRenewal: Promise<void> | undefined;

  instance.interceptors.response.use(undefined, async (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401) throw error;
    const config = error.config as RetriableRequestConfig | undefined;
    const rejectedToken = /^Bearer (.+)$/.exec(
      String(config?.headers.Authorization ?? ''),
    )?.[1];
    if (!config || !rejectedToken || config.sessionRetried) throw error;

    pendingRenewal ??= withRefreshLock(() =>
      renewSession(instance, rejectedToken),
    ).finally(() => {
      pendingRenewal = undefined;
    });
    await pendingRenewal;

    if (!window.localStorage.getItem(CUSTOMER_ACCESS_TOKEN_KEY)) {
      window.dispatchEvent(new Event(CUSTOMER_SESSION_EXPIRED_EVENT));
      if (config.method !== 'get') throw error;
    }

    // The request interceptor attaches the renewed token, if there is one.
    config.headers.delete('Authorization');
    config.sessionRetried = true;
    return instance.request(config);
  });
}
