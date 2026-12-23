import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios';
import type { ApiResponse } from '../../../shared/types/apiType';

interface Contact {
  fullName: string;
  phone: string | null;
}
interface Profile extends Contact {
  id: string;
  email: string;
  hasPassword: boolean;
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
  async changePassword(currentPassword: string, newPassword: string) {
    await axiosInstance.post(
      endpoint + '/change-password',
      { currentPassword, newPassword },
      { withCredentials: true },
    );
  },
};
