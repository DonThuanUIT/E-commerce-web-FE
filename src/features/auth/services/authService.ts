import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { guestCartTokenStorage } from '../../cart/utils/guestCartTokenStorage.ts';
import type {
  CustomerSessionResponse,
  LoginUserRequest,
  RegisterUserRequest,
  RegisteredUser,
} from '../types/auth';

/**
 * Service to handle customer authentication & registration REST endpoints.
 */
export const authService = {
  async verifyEmail(token: string): Promise<true> {
    await axiosInstance.get('/v1/auth/verify-email', { params: { token } });
    return true;
  },
  /** Succeeds for any address, so it does not reveal which emails are registered. */
  async resendVerification(email: string): Promise<void> {
    await axiosInstance.post('/v1/auth/resend-verification', { email });
  },
  async forgotPassword(email: string): Promise<void> {
    await axiosInstance.post('/v1/auth/forgot-password', { email });
  },
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await axiosInstance.post(
      '/v1/auth/reset-password',
      { token, newPassword },
      { withCredentials: true },
    );
  },
  async logout(): Promise<void> {
    await axiosInstance.post('/v1/auth/logout', null, {
      withCredentials: true,
    });
  },

  /**
   * Registers a new customer account.
   *
   * @param request - Registration parameters (fullName, email, password)
   * @param signal - Optional AbortSignal for request cancellation
   * @returns Newly created user information
   */
  async register(
    request: RegisterUserRequest,
    signal?: AbortSignal,
  ): Promise<RegisteredUser> {
    const response = await axiosInstance.post<ApiResponse<RegisteredUser>>(
      '/v1/auth/register',
      request,
      { signal },
    );

    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Account registration failed'),
    );
  },

  /**
   * Authenticates an active, email-verified customer account.
   */
  async login(
    request: LoginUserRequest,
    signal?: AbortSignal,
    guestCartToken = guestCartTokenStorage.getToken(),
  ): Promise<CustomerSessionResponse> {
    const response = await axiosInstance.post<
      ApiResponse<CustomerSessionResponse>
    >('/v1/auth/login', request, {
      signal,
      withCredentials: true,
      headers: guestCartToken
        ? { 'X-Guest-Cart-Token': guestCartToken }
        : undefined,
    });

    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }

    throw new Error(
      response.data?.error?.message || msg('Invalid email or password'),
    );
  },
};
