import { msg } from '../../../shared/i18n/language.ts';
import axios from 'axios';
import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type { ImageUploadTicket } from '../types/productImageUpload';

/** Milliseconds allowed for one file, long enough for 10 MB on a slow connection. */
const uploadTimeout = 120_000;

/** Two-step image upload: the CNWeb server signs, Cloudinary stores the file. */
export const productImageUploadService = {
  /**
   * Requests a ticket reusable for every file of one batch.
   * @param {AbortSignal} [signal] - Cancels the request when the form closes.
   * @returns {Promise<ImageUploadTicket>} Upload URL and signed form fields.
   * @throws {ApiRequestError} Normalized failure, including
   * `IMAGE_UPLOAD_NOT_CONFIGURED` when the server has no Cloudinary account.
   * @throws {Error} Successful response with missing data or an invalid envelope.
   */
  async createTicket(signal?: AbortSignal): Promise<ImageUploadTicket> {
    const response = await staffAxios.post<ApiResponse<ImageUploadTicket>>(
      '/v1/admin/products/image-uploads/signature',
      undefined,
      { signal },
    );
    if (response.data?.success && response.data.data) {
      return response.data.data;
    }
    throw new Error(msg('Failed to prepare the image upload'));
  },

  /**
   * Sends one file to Cloudinary. Uses plain Axios because the shared clients would
   * attach the staff token, which must not reach a third party.
   * @param {ImageUploadTicket} ticket - Unexpired ticket from {@link createTicket}.
   * @param {File} file - Image already checked for type and size.
   * @param {AbortSignal} [signal] - Cancels the transfer when the form closes.
   * @returns {Promise<string>} HTTPS address of the stored image.
   * @throws {ApiRequestError} `IMAGE_REJECTED` when Cloudinary refuses the file.
   * @throws {Error} Network failure, cancellation or a response without an address.
   */
  async uploadImage(
    ticket: ImageUploadTicket,
    file: File,
    signal?: AbortSignal,
  ): Promise<string> {
    const body = new FormData();
    for (const [name, value] of Object.entries(ticket.fields))
      body.append(name, value);
    body.append('file', file);
    try {
      const response = await axios.post<{ secure_url?: unknown }>(
        ticket.uploadUrl,
        body,
        { signal, timeout: uploadTimeout },
      );
      const url = response.data?.secure_url;
      if (typeof url === 'string' && url.startsWith('https://')) return url;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 400)
        throw new ApiRequestError(
          {
            status: 400,
            code: 'IMAGE_REJECTED',
            message: msg('The image was rejected.'),
            timestamp: new Date().toISOString(),
            fieldErrors: [],
          },
          error,
        );
      throw error;
    }
    throw new Error(msg('The image host returned no address'));
  },
};
