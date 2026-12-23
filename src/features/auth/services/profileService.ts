import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import type { OAuthProvider } from '../types/auth';

interface Contact {
  fullName: string;
  phone: string | null;
}
/** Profile of the signed-in customer. */
export interface Profile extends Contact {
  id: string;
  email: string;
  hasPassword: boolean;
  /** Social login providers the customer can sign in with. */
  linkedProviders: OAuthProvider['provider'][];
}

const endpoint = '/v1/customers/me';
function unwrap(response: ApiResponse<Profile>) {
  if (!response.success || !response.data)
    throw new Error(msg('Invalid customer profile'));
  return response.data;
}

export const profileService = {
  async get(signal: AbortSignal) {
    return unwrap(
      (await axiosInstance.get<ApiResponse<Profile>>(endpoint, { signal }))
        .data,
    );
  },
  async update(contact: Partial<Contact>) {
    return unwrap(
      (await axiosInstance.patch<ApiResponse<Profile>>(endpoint, contact)).data,
    );
  },
  /**
   * Prepares adding a provider to the signed-in customer; valid for two minutes.
   *
   * @returns Address to open as a full page navigation in this browser, whose cookie
   * identifies the customer.
   */
  async startLinking(option: OAuthProvider): Promise<string> {
    const response = await axiosInstance.post<
      ApiResponse<{ authorizationPath: string }>
    >(`/v1/auth/oauth/${option.provider}/link`, null, {
      withCredentials: true,
    });
    if (!response.data.data) throw new Error('Missing authorization path');
    return new URL(
      response.data.data.authorizationPath,
      option.authorizationUrl,
    ).href;
  },
  async unlinkProvider(provider: OAuthProvider['provider']) {
    return unwrap(
      (
        await axiosInstance.delete<ApiResponse<Profile>>(
          `${endpoint}/linked-providers/${provider}`,
        )
      ).data,
    );
  },
  async changePassword(currentPassword: string, newPassword: string) {
    await axiosInstance.post(
      endpoint + '/change-password',
      { currentPassword, newPassword },
      { withCredentials: true },
    );
  },
};
