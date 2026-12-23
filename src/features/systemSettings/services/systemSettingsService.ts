import { msg } from '../../../shared/i18n/language.ts';
import type { AxiosInstance } from 'axios';
import type { ApiResponse } from '../../../shared/types/apiType.ts';
import type {
  StoreSettings,
  SystemSettings,
  UpdateSystemSettingsPayload,
} from '../types/systemSettingsType.ts';

/**
 * Reads the payload of a successful CNWeb envelope.
 *
 * @param {ApiResponse<T>} body - Response envelope.
 * @param {string} fallback - Message used when the envelope has no error message.
 * @returns {T} The successful payload.
 * @throws {Error} When the envelope reports failure or carries no data.
 */
function unwrap<T>(body: ApiResponse<T> | undefined, fallback: string): T {
  if (body?.success && body.data) {
    return body.data;
  }
  throw new Error((body && !body.success && body.error?.message) || fallback);
}

/**
 * Creates the admin settings API (`/api/v1/admin/settings`, US-40) on the given client.
 *
 * Callers pass `staffAxios` so requests carry the staff token and failures are
 * normalized into `ApiRequestError` with field errors.
 *
 * @param {AxiosInstance} client - Authenticated staff HTTP client.
 * @returns Service methods for reading and saving settings.
 */
export function createAdminSystemSettingsService(client: AxiosInstance) {
  return {
    /**
     * Loads the effective settings and payment gateway state.
     *
     * @param {AbortSignal} [signal] - Cancels the request when the query is dropped.
     * @returns {Promise<SystemSettings>} Current settings.
     */
    async getSettings(signal?: AbortSignal): Promise<SystemSettings> {
      const response = await client.get<ApiResponse<SystemSettings>>(
        '/v1/admin/settings',
        { signal },
      );
      return unwrap(response.data, msg('Could not load settings'));
    },

    /**
     * Saves every editable setting; the server audits the changed values.
     *
     * @param {UpdateSystemSettingsPayload} payload - Complete settings to save.
     * @returns {Promise<SystemSettings>} Settings after saving.
     */
    async updateSettings(
      payload: UpdateSystemSettingsPayload,
    ): Promise<SystemSettings> {
      const response = await client.put<ApiResponse<SystemSettings>>(
        '/v1/admin/settings',
        payload,
      );
      return unwrap(response.data, msg('Could not save settings'));
    },
  };
}

/**
 * Creates the public store policy API (`/api/v1/store-settings`) on the given client.
 *
 * @param {AxiosInstance} client - Storefront HTTP client.
 * @returns Service method for reading the public store settings.
 */
export function createStoreSettingsService(client: AxiosInstance) {
  return {
    /**
     * Loads the shipping, return and payment policy shown to customers.
     *
     * @param {AbortSignal} [signal] - Cancels the request when the query is dropped.
     * @returns {Promise<StoreSettings>} Public store settings.
     */
    async getStoreSettings(signal?: AbortSignal): Promise<StoreSettings> {
      const response = await client.get<ApiResponse<StoreSettings>>(
        '/v1/store-settings',
        { signal },
      );
      return unwrap(response.data, msg('Could not load store policy'));
    },
  };
}
