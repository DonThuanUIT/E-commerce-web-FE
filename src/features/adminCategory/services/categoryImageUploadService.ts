import type { AxiosInstance } from 'axios';
import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType.ts';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import { productImageUploadService } from '../../product/services/productImageUploadService.ts';
import type { ImageUploadTicket } from '../../product/types/productImageUpload.ts';

/**
 * Two-step category avatar upload: the CNWeb server signs a ticket scoped to the
 * category folder (`category:write`), and Cloudinary stores the file directly.
 */
export function createCategoryImageUploadService(client: AxiosInstance) {
  return {
    async createTicket(signal?: AbortSignal): Promise<ImageUploadTicket> {
      const response = await client.post<ApiResponse<ImageUploadTicket>>(
        '/v1/admin/categories/image-uploads/signature',
        undefined,
        { signal },
      );
      if (response.data?.success && response.data.data) {
        return response.data.data;
      }
      throw new Error(msg('Failed to prepare the image upload'));
    },

    async uploadCategoryImage(
      file: File,
      signal?: AbortSignal,
    ): Promise<string> {
      const ticket = await this.createTicket(signal);
      return productImageUploadService.uploadImage(ticket, file, signal);
    },
  };
}

export const categoryImageUploadService =
  createCategoryImageUploadService(staffAxios);
