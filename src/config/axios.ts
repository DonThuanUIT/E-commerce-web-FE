import axios from 'axios';
import { setupResponseInterceptor } from './interceptors/responseInterceptor.ts';

/**
 * Shared HTTP client for feature services using paths relative to the API root.
 *
 * Uses the trimmed `VITE_BE_API_URL`, falling back to `/api` when absent or blank.
 * Requests time out after 10 seconds and ask for JSON with Vietnamese messages.
 * Axios determines the request content type from the supplied body.
 *
 * {@link setupResponseInterceptor} preserves successful Axios responses and
 * normalizes failures while leaving cancellation errors intact. Callers read the
 * CNWeb envelope through `response.data` and handle errors in their own workflow.
 */
export const axiosInstance = axios.create({
  baseURL: import.meta.env?.VITE_BE_API_URL?.trim() || '/api',
  timeout: 10_000,
  headers: {
    Accept: 'application/json',
    'Accept-Language': 'vi',
  },
});

// A reset on another device revokes the old token. It must not block re-entry.
const publicAuthPaths = new Set([
  '/v1/auth/login',
  '/v1/auth/register',
  '/v1/auth/forgot-password',
  '/v1/auth/reset-password',
  '/v1/banners/active',
  '/v1/store-settings',
]);

axiosInstance.interceptors.request.use((config) => {
  const url = config.url ?? '';
  if (publicAuthPaths.has(url) || url.startsWith('/v1/shipments/track/')) {
    return config;
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  ) {
    const token = window.localStorage.getItem('customer_access_token');
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

setupResponseInterceptor(axiosInstance);
